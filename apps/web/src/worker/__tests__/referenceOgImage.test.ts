import { describe, expect, it, spyOn } from 'bun:test'
import type { ImageCache } from '../linkPreview'
import type { ReferenceOgEnv } from '../referenceOgImage'
import { referenceCardOf, referenceOgImage } from '../referenceOgImage'

/**
 * A reference page with no art names its own card as its og:image, and the
 * Worker draws that card on the miss through Browser Rendering: only for a
 * page that exists, once per deploy, and the default image whenever it cannot.
 */

const ORIGIN = 'https://salvageunion.io'
const PAGES = new Set(['/chassis/mule/', '/chassis/mule/pattern/hauler/', '/og-image.png'])

function assets() {
  const asked: string[] = []
  return {
    asked,
    fetch: async (request: Request) => {
      const path = new URL(request.url).pathname
      asked.push(path)
      if (!PAGES.has(path)) return new Response('missing', { status: 404 })
      return path === '/og-image.png'
        ? new Response('DEFAULT', { headers: { 'content-type': 'image/png' } })
        : new Response('<html></html>', { headers: { 'content-type': 'text/html' } })
    },
  }
}

function memoryCache(): ImageCache & { keys: string[] } {
  const store = new Map<string, Response>()
  return {
    keys: [],
    async match(key) {
      return store.get(key.url)?.clone()
    },
    async put(key, response) {
      this.keys.push(key.url)
      store.set(key.url, response)
    },
  }
}

type Rendered = { url: string; body: Record<string, unknown> }

function browser(ok = true) {
  const calls: Rendered[] = []
  const fetch = async (input: Request | string, init?: RequestInit) => {
    calls.push({ url: String(input), body: JSON.parse(String(init?.body)) })
    return ok
      ? new Response('PNG', { headers: { 'content-type': 'image/png' } })
      : new Response('{"success":false}', {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
  }
  return { calls, fetch }
}

function envWith(overrides: Partial<ReferenceOgEnv> = {}): ReferenceOgEnv & {
  ASSETS: ReturnType<typeof assets>
} {
  return {
    ASSETS: assets(),
    CF_ACCOUNT_ID: 'acct',
    BROWSER_RENDERING_TOKEN: 'token',
    ...overrides,
  } as ReferenceOgEnv & { ASSETS: ReturnType<typeof assets> }
}

const get = (path: string) => new Request(`${ORIGIN}${path}`)

describe('referenceCardOf', () => {
  it('reads an entity’s card and a pattern’s', () => {
    expect(referenceCardOf('/chassis/mule.og.png')).toEqual({ schema: 'chassis', item: 'mule' })
    expect(referenceCardOf('/chassis/mule/pattern/hauler.og.png')).toEqual({
      schema: 'chassis',
      item: 'mule',
      pattern: 'hauler',
    })
  })

  it('names nothing for any other path', () => {
    for (const path of [
      '/og-image.png',
      '/chassis/mule/',
      '/chassis/mule.png',
      '/a/b/c.og.png',
      '/Chassis/Mule.og.png',
      '/chassis/../mule.og.png',
    ]) {
      expect(referenceCardOf(path)).toBeNull()
    }
  })
})

describe('referenceOgImage', () => {
  it('screenshots the card on /og-card/, waits for that card, and caches it per deploy', async () => {
    const env = envWith()
    const cache = memoryCache()
    const shot = browser()
    const res = await referenceOgImage(get('/chassis/mule/pattern/hauler.og.png'), env, {
      cache,
      fetch: shot.fetch,
      deploy: 'abc123',
    })
    expect(res?.status).toBe(200)
    expect(res?.headers.get('content-type')).toBe('image/png')
    expect(await res?.text()).toBe('PNG')
    expect(shot.calls).toHaveLength(1)
    expect(shot.calls[0]?.url).toBe(
      'https://api.cloudflare.com/client/v4/accounts/acct/browser-rendering/screenshot'
    )
    expect(shot.calls[0]?.body.url).toBe(
      `${ORIGIN}/og-card/?schema=chassis&item=mule&pattern=hauler`
    )
    expect(shot.calls[0]?.body.waitForSelector).toEqual({
      selector: 'html[data-og-current="chassis/mule/pattern/hauler"]',
      timeout: 20_000,
    })
    expect(cache.keys).toEqual([`${ORIGIN}/chassis/mule/pattern/hauler.og.png?v=abc123`])

    const again = await referenceOgImage(get('/chassis/mule/pattern/hauler.og.png'), env, {
      cache,
      fetch: shot.fetch,
      deploy: 'abc123',
    })
    expect(await again?.text()).toBe('PNG')
    expect(shot.calls).toHaveLength(1)
  })

  it('leaves a path that names no built page to the miss, spending no render', async () => {
    const shot = browser()
    for (const path of ['/chassis/nope.og.png', '/robots.og.txt', '/chassis/mule/']) {
      expect(
        await referenceOgImage(get(path), envWith(), { cache: memoryCache(), fetch: shot.fetch })
      ).toBeNull()
    }
    expect(shot.calls).toHaveLength(0)
  })

  it('answers the default image, uncached, when it cannot draw the card', async () => {
    const cases: [string, Partial<ReferenceOgEnv>, boolean][] = [
      ['no rendering secrets', { BROWSER_RENDERING_TOKEN: undefined }, true],
      [
        'past the rate limit',
        { OG_RENDER_LIMIT: { limit: async () => ({ success: false }) } },
        true,
      ],
      ['a failed render', {}, false],
    ]
    // A failed render is reported for Workers Issues; keep it out of the run's output.
    const logged = spyOn(console, 'error').mockImplementation(() => {})
    for (const [, overrides, rendersOk] of cases) {
      const cache = memoryCache()
      const res = await referenceOgImage(get('/chassis/mule.og.png'), envWith(overrides), {
        cache,
        fetch: browser(rendersOk).fetch,
      })
      expect(res?.status).toBe(200)
      expect(res?.headers.get('cache-control')).toBe('no-store')
      expect(await res?.text()).toBe('DEFAULT')
      expect(cache.keys).toEqual([])
    }
    expect(logged).toHaveBeenCalledTimes(1)
    logged.mockRestore()
  })
})
