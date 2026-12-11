import { describe, expect, it } from 'bun:test'
import { inSitemap, lastmodFor } from '../sitemap'

describe('inSitemap', () => {
  it('lists a page', () => {
    expect(inSitemap('/chassis/mule/')).toBe(true)
    expect(inSitemap('/')).toBe(true)
  })

  it('keeps the named pages out, and the kit’s own', () => {
    for (const route of ['/404/', '/og-card/', '/build/', '/search/', '/offline/'])
      expect(inSitemap(route)).toBe(false)
  })

  it('keeps an unfurl image or an og-card sub-page out even when unnamed', () => {
    expect(inSitemap('/chassis/mule.og.png')).toBe(false)
    expect(inSitemap('/og-card/chassis/')).toBe(false)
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
