import { describe, expect, it } from 'bun:test'
import { SITE_URL } from '../../../src/lib/constants'
import { lastmodFor, passesSitemapFilter } from '../sitemap'

describe('passesSitemapFilter', () => {
  it('lists a page', () => {
    expect(passesSitemapFilter(`${SITE_URL}/chassis/mule/`)).toBe(true)
    expect(passesSitemapFilter(`${SITE_URL}/`)).toBe(true)
  })

  it('keeps the named pages out', () => {
    for (const route of ['/404/', '/og-card/', '/build/'])
      expect(passesSitemapFilter(`${SITE_URL}${route}`)).toBe(false)
  })

  it('keeps an image route, an unfurl image or an og-card-ish page out even when unnamed', () => {
    expect(passesSitemapFilter(`${SITE_URL}/chassis/mule/image/`)).toBe(false)
    expect(passesSitemapFilter(`${SITE_URL}/chassis/mule.og.png`)).toBe(false)
    expect(passesSitemapFilter(`${SITE_URL}/og-card/chassis/`)).toBe(false)
  })
})

describe('lastmodFor', () => {
  it('a page with no dated source carries no lastmod, never a guess', () => {
    expect(lastmodFor('https://salvageunion.io/about/')).toBeUndefined()
    expect(lastmodFor('https://salvageunion.io/')).toBeUndefined()
    expect(lastmodFor('https://salvageunion.io/schema/chassis/')).toBeUndefined()
  })

  it('the changelog is dated by its newest day, or not at all where history is shallow', () => {
    const date = lastmodFor('https://salvageunion.io/changelog/')
    if (date !== undefined) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('an entity page is dated by its data, or not at all where history is shallow', () => {
    const date = lastmodFor('https://salvageunion.io/chassis/mule/')
    if (date !== undefined) expect(Number.isNaN(Date.parse(date))).toBe(false)
  })
})
