/**
 * The reference pages' link-preview pictures, rendered on request.
 *
 * An entity page with no art names its own card as its `og:image`
 * (`entityPageHead`): `/chassis/mule.og.png`, or
 * `/chassis/mule/pattern/hauler.og.png` for a pattern (`ogImagePath`). No file
 * is built there, so the request is a miss and reaches this module, which
 * screenshots the card on `/og-card/` through Cloudflare Browser Rendering,
 * the way shared sheets' previews are drawn (`./linkPreview.ts`). The build
 * runs no browser, so it fits Cloudflare's own build environment.
 *
 * - **Only real pages render**: the entity's page must be a built file, so a
 *   made-up path never spends Browser Rendering time.
 * - **Cached per deploy** in the Cache API, keyed by `VITE_COMMIT_REF`: game
 *   data and the card's parts change only with a deploy, so a card renders
 *   once per deploy per Cloudflare location.
 * - **Rate limited** with the sheets' previews (`OG_RENDER_LIMIT`).
 * - **Never broken**: past the cap, without the rendering secrets, or when a
 *   render fails, the answer is the site-wide default image, uncached, so
 *   the unfurl still has a picture and the next request tries again.
 */

import { DEFAULT_OG_IMAGE } from '../lib/constants'
import type { Fetch, ImageCache, PreviewEnv } from './linkPreview'
import { screenshot } from './linkPreview'

type Assets = { fetch(request: Request): Promise<Response> }

export type ReferenceOgEnv = Pick<
  PreviewEnv,
  'CF_ACCOUNT_ID' | 'BROWSER_RENDERING_TOKEN' | 'OG_RENDER_LIMIT'
> & { ASSETS: Assets }

/** The card a reference picture path names. */
export type ReferenceCard = { schema: string; item: string; pattern?: string }

const SEGMENT = '[a-z0-9][a-z0-9-]{0,95}'
const CARD_PATH = new RegExp(`^/(${SEGMENT})/(${SEGMENT})(?:/pattern/(${SEGMENT}))?\\.og\\.png$`)

/** The card a path names (`ogImagePath`'s grammar), or null. */
export function referenceCardOf(pathname: string): ReferenceCard | null {
  const match = CARD_PATH.exec(pathname)
  if (!match) return null
  const [, schema = '', item = '', pattern] = match
  return pattern ? { schema, item, pattern } : { schema, item }
}

/** The page the card belongs to: it must exist for the card to render. */
function pageOf(card: ReferenceCard): string {
  const item = `/${card.schema}/${card.item}/`
  return card.pattern ? `${item}pattern/${card.pattern}/` : item
}

/** `/og-card/` names its target this way (`OgCardIsland`). */
function surfaceOf(card: ReferenceCard): string {
  const query = new URLSearchParams({ schema: card.schema, item: card.item })
  if (card.pattern) query.set('pattern', card.pattern)
  return `/og-card/?${query}`
}

/** The marker `OgCardIsland` sets once this card, never another, is drawn. */
function readyOf(card: ReferenceCard): string {
  const key = card.pattern
    ? `${card.schema}/${card.item}/pattern/${card.pattern}`
    : `${card.schema}/${card.item}`
  return `html[data-og-current="${key}"]`
}

const DEPLOY = import.meta.env.VITE_COMMIT_REF ?? 'unversioned'

/** The site-wide default image, for any card that could not be drawn. */
async function fallback(url: URL, env: ReferenceOgEnv): Promise<Response> {
  const image = await env.ASSETS.fetch(new Request(new URL(DEFAULT_OG_IMAGE, url)))
  const headers = new Headers(image.headers)
  headers.set('cache-control', 'no-store')
  return new Response(image.body, { status: image.ok ? 200 : 404, headers })
}

/**
 * Answer a reference picture path: the card, from the cache or freshly
 * rendered; `null` when the path names no reference page, so the caller
 * answers it as any other miss.
 */
export async function referenceOgImage(
  request: Request,
  env: ReferenceOgEnv,
  deps: { cache: ImageCache | undefined; fetch?: Fetch; deploy?: string }
): Promise<Response | null> {
  const url = new URL(request.url)
  const card = referenceCardOf(url.pathname)
  if (card === null) return null
  const page = await env.ASSETS.fetch(new Request(new URL(pageOf(card), url), { method: 'GET' }))
  if (!page.ok) return null

  const key = new Request(`${url.origin}${url.pathname}?v=${deps.deploy ?? DEPLOY}`)
  const cached = await deps.cache?.match(key)
  if (cached) return cached

  if (!env.CF_ACCOUNT_ID || !env.BROWSER_RENDERING_TOKEN) return fallback(url, env)
  const allowed = (await env.OG_RENDER_LIMIT?.limit({ key: 'og-render' }))?.success ?? true
  if (!allowed) return fallback(url, env)

  const png = await screenshot(
    env,
    `${url.origin}${surfaceOf(card)}`,
    deps.fetch ?? fetch,
    readyOf(card)
  )
  if (png === null) return fallback(url, env)
  const response = new Response(png, {
    headers: {
      'content-type': 'image/png',
      // A day: a deploy changes the cache key, and unfurl services keep their
      // own copy far longer anyway.
      'cache-control': 'public, max-age=86400',
    },
  })
  await deps.cache?.put(key, response.clone())
  return response
}
