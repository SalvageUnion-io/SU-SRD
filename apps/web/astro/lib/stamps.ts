/**
 * stamps — fills in the footer stamps' shadow roots on a reference page, and
 * those of the /bot page's `st-discord-reply` pictures (`reference/DiscordReply.tsx`).
 *
 * The site `Footer` draws the JRVS.works stamp (`@srdtown/ui`) and Rolls by
 * RANDSUM (`@randsum/ui`) as their React wrappers, which render each element's
 * bare tag. A reference page loads no script for its footer, so this writes
 * each tag's shadow root into the page (Declarative Shadow DOM, the kits' own
 * server rendering): the stamps show, and link, with no script at all. The app
 * renders them in the browser instead, where its bundle defines the elements.
 */

import { renderToString as renderRandsum } from '@randsum/ui/ssr'
import { renderToString as renderSrdTown } from '@srdtown/ui/ssr'

/**
 * A kit tag as React renders it: the element, its attributes, nothing inside.
 * The stamps, and the /bot page's pictures of the bot's replies.
 */
const STAMP = /<(st-jrvs-works-stamp|randsum-rolls-by|st-discord-reply)(?:\s[^>]*)?><\/\1>/g

/**
 * Lit's hydration markers. Nothing hydrates these copies (a reference page
 * never defines the elements), so they are bytes on every page for nothing.
 */
const LIT_MARKERS = /<!--\/?lit-[^>]*-->|<\?lit\$\d+\$>/g

/** One render per distinct tag: every page's footer draws the same two. */
const rendered = new Map<string, Promise<string>>()

function render(tag: string, markup: string): Promise<string> {
  const cached = rendered.get(markup)
  if (cached) return cached
  const html = (tag === 'randsum-rolls-by' ? renderRandsum(markup) : renderSrdTown(markup)).then(
    (out) => {
      // A tag the kit did not render would ship an empty box: refuse the build.
      if (!out.includes('<template shadowroot')) {
        throw new Error(`[build] ${tag} rendered no shadow root`)
      }
      return out.replace(LIT_MARKERS, '')
    }
  )
  rendered.set(markup, html)
  return html
}

/** `body` with every stamp's tag server-rendered. */
export async function renderStamps(body: string): Promise<string> {
  const matches = [...body.matchAll(STAMP)]
  if (matches.length === 0) return body
  const html = await Promise.all(matches.map(([markup, tag = '']) => render(tag, markup)))
  let out = ''
  let last = 0
  matches.forEach((match, i) => {
    out += body.slice(last, match.index) + html[i]
    last = match.index + match[0].length
  })
  return out + body.slice(last)
}
