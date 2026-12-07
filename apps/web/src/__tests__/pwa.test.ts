/**
 * The one service worker's workbox options (`../pwa.ts`), asserted directly.
 * How workbox-build renders them is proven by the build itself (`generateSW`
 * rejects an invalid rule, and CI's `build-web` runs it) and was checked in
 * the emitted `sw.js`.
 */

import { describe, expect, test } from 'bun:test'
import { Glob } from 'bun'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { APP_BASE, appPath, GAMES_ROOT, RETIRED_ROOTS, routeInApp } from '../lib/appBase'
import {
  APP_PATH,
  NAVIGATION_TIMEOUT_SECONDS,
  OFFLINE_PAGE,
  PAGES_CACHE,
  RUNTIME_CACHING,
  SITE_MANIFEST,
  WORKBOX_OPTIONS,
} from '../pwa'

type Matcher = (options: { request: Request; url: URL }) => boolean

const requestOf = (mode: RequestMode, path = '/chassis/') => ({
  request: { mode } as Request,
  url: new URL(`https://salvageunion.io${path}`),
})

/** The first rule that matches, as workbox routes it. */
const ruleFor = (mode: RequestMode, path: string) =>
  RUNTIME_CACHING.find(
    (rule) => typeof rule.urlPattern === 'function' && rule.urlPattern(requestOf(mode, path))
  )

describe('builder navigations', () => {
  test.each([APP_BASE, appPath('/'), appPath('/pilots/x')])(
    '%s goes to the network, then the precached shell',
    (path) => {
      const rule = ruleFor('navigate', path)
      expect(rule?.handler).toBe('NetworkOnly')
      expect(rule?.options).toEqual({ precacheFallback: { fallbackURL: 'build/index.html' } })
    }
  )
})

describe('the app paths', () => {
  test.each([
    APP_BASE,
    appPath('/'),
    appPath('/pilots/x'),
    GAMES_ROOT,
    appPath('/campaigns/x'),
    ...RETIRED_ROOTS,
    '/games/invite/x',
    '/gamesroom/',
    '/',
    '/chassis/',
    '/builder/',
    '/playbook/',
  ])('%s is the app exactly where routeInApp says so', (path) => {
    expect(APP_PATH.test(path)).toBe(routeInApp(path) !== null)
  })

  test('are the ones the app rule spells out', () => {
    const appRule = ruleFor('navigate', APP_BASE)
    expect(String(appRule?.urlPattern)).toContain(`${APP_PATH}.test(url.pathname)`)
  })

  test('are the ones sw-lifecycle.js spells out', () => {
    const lifecycle = readFileSync(join(import.meta.dir, '../../public/sw-lifecycle.js'), 'utf8')
    expect(lifecycle).toContain(`const BUILDER = ${APP_PATH}`)
  })
})

describe('page navigations', () => {
  test.each(['/chassis/', '/buildings/', '/'])('%s goes to the network first', (path) => {
    const rule = ruleFor('navigate', path)
    expect(rule?.handler).toBe('NetworkFirst')
    expect(rule?.options).toMatchObject({
      cacheName: PAGES_CACHE,
      networkTimeoutSeconds: NAVIGATION_TIMEOUT_SECONDS,
    })
  })

  test('the home page, where the installed app opens, falls back to its precached copy', () => {
    expect(ruleFor('navigate', '/')?.options).toMatchObject({
      precacheFallback: { fallbackURL: 'index.html' },
    })
  })

  test('a page with no saved copy falls back to the offline page, never to another page', () => {
    expect(ruleFor('navigate', '/chassis/')?.options).toMatchObject({
      precacheFallback: { fallbackURL: OFFLINE_PAGE },
    })
    expect(OFFLINE_PAGE).toBe('offline/index.html')
  })

  test('the offline page is the route Astro emits there, kept out of the sitemap', async () => {
    const { offlinePage } = await import('../reference/pages/offline.page')
    const { NOT_IN_SITEMAP } = await import('../../astro/build/sitemap')
    expect(`${offlinePage.pattern.slice(1)}/index.html`).toBe(OFFLINE_PAGE)
    expect(NOT_IN_SITEMAP.has(offlinePage.pattern)).toBe(true)
  })

  test('fall back to the cache only after a short wait', () => {
    expect(NAVIGATION_TIMEOUT_SECONDS).toBeGreaterThan(0)
    expect(NAVIGATION_TIMEOUT_SECONDS).toBeLessThanOrEqual(5)
  })
})

describe('the navigation rules', () => {
  const navigation = RUNTIME_CACHING.filter((rule) => typeof rule.urlPattern === 'function')

  test.each(['cors', 'no-cors', 'same-origin'] as const)(
    'leave a %s request (a chunk, an API call) to the precache and the network',
    (mode) => {
      expect(ruleFor(mode, '/assets/index-DEADBEEF.js')).toBeUndefined()
    }
  )

  test('survive being stringified into sw.js', () => {
    // workbox-build writes `urlPattern.toString()` into the worker, so a
    // closure over this module would be a ReferenceError there.
    for (const rule of navigation) {
      const original = rule.urlPattern as Matcher
      const rebuilt = new Function(`return (${original.toString()})`)() as Matcher
      for (const path of ['/', '/build/', '/campaigns/x', '/chassis/']) {
        expect(rebuilt(requestOf('navigate', path))).toBe(original(requestOf('navigate', path)))
      }
    }
  })

  test('no precache route answers a navigation first', () => {
    // precacheAndRoute registers before every runtime rule and, by default,
    // maps `/` and `/build/` onto their index.html: cache-first.
    expect(WORKBOX_OPTIONS.directoryIndex).toBeNull()
    expect(WORKBOX_OPTIONS.navigateFallback).toBeNull()
  })
})

describe('the data rules', () => {
  test('cache only what a page fetches: the search index', () => {
    const data = RUNTIME_CACHING.filter((r) => r.urlPattern instanceof RegExp)
    expect(data.map((r) => String(r.urlPattern))).toEqual([String(/\/search-index\.json$/)])
  })
})

describe('the search index', () => {
  test('is cached, so search works offline', () => {
    const rule = RUNTIME_CACHING.find(
      (r) => r.urlPattern instanceof RegExp && r.urlPattern.test('/search-index.json')
    )
    expect(rule?.handler).toBe('StaleWhileRevalidate')
  })
})

describe('the precache', () => {
  const matches = (file: string) =>
    WORKBOX_OPTIONS.globPatterns.some((glob) => new Glob(glob).match(file)) &&
    !WORKBOX_OPTIONS.globIgnores.some((glob) => new Glob(glob).match(file))

  test('holds both halves, so either opens offline from the other', () => {
    expect(matches('index.html')).toBe(true)
    expect(matches('build/index.html')).toBe(true)
    expect(matches(OFFLINE_PAGE)).toBe(true)
    expect(matches('assets/islands-DEADBEEF.js')).toBe(true)
    expect(matches('assets/main-DEADBEEF.js')).toBe(true)
    expect(matches('assets/base-DEADBEEF.css')).toBe(true)
    expect(matches('web-app-manifest-192x192.png')).toBe(true)
  })

  test('holds no other page, and no retired worker', () => {
    expect(matches('chassis/mule/index.html')).toBe(false)
    expect(matches('build/starter.html')).toBe(false)
    expect(matches('build/starter/crawler/x.html')).toBe(false)
    expect(matches('build/sw.js')).toBe(false)
    expect(matches('og-image.png')).toBe(false)
  })

  test('holds the faces Astro emits', () => {
    expect(matches('assets/fonts/1a2b3c4d5e6f.woff2')).toBe(true)
  })

  test("keeps workbox-build's default ignore, which setting globIgnores replaces", () => {
    expect(WORKBOX_OPTIONS.globIgnores).toContain('**/node_modules/**/*')
  })
})

describe('the one install', () => {
  const manifest = JSON.parse(
    readFileSync(join(import.meta.dir, '../../public/site.webmanifest'), 'utf8')
  )

  test('is the whole site, opening at its home page', () => {
    expect(manifest).toMatchObject({ id: '/', start_url: '/', scope: '/' })
    expect(manifest.name).toBe('SalvageUnion.io')
  })

  test('is linked from the same address every page names', () => {
    expect(SITE_MANIFEST).toBe('/site.webmanifest')
  })

  type Image = { src: string; sizes: string; type: string; form_factor?: string }
  const PUBLIC = join(import.meta.dir, '../../public')

  /** A PNG's own width and height, from its IHDR chunk. */
  const pngSize = (src: string) => {
    const file = readFileSync(join(PUBLIC, src))
    expect(file.subarray(1, 4).toString('latin1')).toBe('PNG')
    return `${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`
  }

  const images: Image[] = [
    ...manifest.icons,
    ...manifest.screenshots,
    ...manifest.shortcuts.flatMap((shortcut: { icons: Image[] }) => shortcut.icons),
  ]

  test.each(images.map((image) => [image.src, image] as const))(
    '%s is a PNG of the size the manifest declares',
    (_src, image) => {
      expect(image.type).toBe('image/png')
      expect(pngSize(image.src)).toBe(image.sizes)
    }
  )

  test('has what a browser needs to offer it: both icon sizes, plain and maskable', () => {
    for (const purpose of ['any', 'maskable']) {
      const sizes = manifest.icons
        .filter((icon: { purpose: string }) => icon.purpose === purpose)
        .map((icon: Image) => icon.sizes)
      expect(sizes).toEqual(['192x192', '512x512'])
    }
    expect(manifest.display).toBe('standalone')
    expect(manifest.lang).toBe('en')
  })

  test.each(['wide', 'narrow'])(
    'has %s screenshots the fuller install dialog accepts, all one shape',
    (form) => {
      const shots = manifest.screenshots.filter((shot: Image) => shot.form_factor === form)
      expect(shots.length).toBeGreaterThanOrEqual(1)
      const shapes = shots.map((shot: Image) => {
        const [width = 0, height = 0] = shot.sizes.split('x').map(Number)
        // Chrome's limits: each side 320 to 3840 px, the long side at most 2.3 times the short.
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(320)
        expect(Math.max(width, height)).toBeLessThanOrEqual(3840)
        expect(Math.max(width, height) / Math.min(width, height)).toBeLessThanOrEqual(2.3)
        expect(width > height).toBe(form === 'wide')
        return width / height
      })
      expect(new Set(shapes).size).toBe(1)
    }
  )

  test('every screenshot says what it shows', () => {
    for (const shot of manifest.screenshots) expect(shot.label.length).toBeGreaterThan(0)
  })

  test("its shortcuts are the Union bar's three tabs, by its names", () => {
    // The same three pairs `shell/__tests__/unionBar.test.ts` holds the bar to.
    expect(manifest.shortcuts.map((s: { name: string; url: string }) => [s.name, s.url])).toEqual([
      ['Reference', '/reference/'],
      ['Builder', '/build/'],
      ['Campaigns', '/campaigns/'],
    ])
    for (const { url } of manifest.shortcuts) expect(url.startsWith(manifest.scope)).toBe(true)
  })

  test('the screenshots are not precached: only the install dialog reads them', () => {
    const precached = (file: string) =>
      WORKBOX_OPTIONS.globPatterns.some((glob) => new Glob(glob).match(file))
    for (const shot of manifest.screenshots) expect(precached(shot.src.slice(1))).toBe(false)
  })
})
