import { describe, expect, test } from 'bun:test'
import { anchorHeadings } from '../headingAnchors'

describe('anchorHeadings', () => {
  test('every h2 and h3 gets its text as an id, and a permalink to it', () => {
    const out = anchorHeadings('<h2 class="x">What is this?</h2><h3>Previous &amp; Next</h3>')
    expect(out).toContain(
      '<h2 id="what-is-this" aria-labelledby="what-is-this-name" class="x"><span id="what-is-this-name">What is this?</span><a class="su-permalink'
    )
    expect(out).toContain('href="#what-is-this"')
    expect(out).toContain('aria-label="Copy link to What is this?"')
    expect(out).toContain('<h3 id="previous-next" aria-labelledby="previous-next-name">')
  })

  test('keeps an id a heading carries, and never repeats one the page holds', () => {
    const out = anchorHeadings(
      '<div id="about"></div><h2 id="tree-hacking">Hacking</h2><h2>About</h2><h2>About</h2>'
    )
    expect(out).toContain(
      '<h2 aria-labelledby="tree-hacking-name" id="tree-hacking"><span id="tree-hacking-name">Hacking</span><a'
    )
    expect(out).toContain('<h2 id="about-2" aria-labelledby="about-2-name">')
    expect(out).toContain('<h2 id="about-3" aria-labelledby="about-3-name">')
  })

  test('a changelog day is its date', () => {
    expect(anchorHeadings('<h2><span><time>2026-12-09</time></span></h2>')).toContain(
      '<h2 id="2026-12-09" aria-labelledby="2026-12-09-name">'
    )
  })

  test('a heading with its permalink is named by its own words, never the control', () => {
    const out = anchorHeadings('<h2>Pilot Bay</h2>')
    expect(out).toContain(
      '<h2 id="pilot-bay" aria-labelledby="pilot-bay-name"><span id="pilot-bay-name">Pilot Bay</span>'
    )
  })

  test('a heading in or holding a link, or hidden, gets the id alone', () => {
    const inLink = anchorHeadings('<a href="/x/"><h3>Hacking Kit</h3></a>')
    const holding = anchorHeadings('<h2>Next: <a href="/y/">Y</a></h2>')
    const hidden = anchorHeadings('<h2 class="su-sr-only">Results</h2>')
    for (const out of [inLink, holding, hidden]) expect(out).not.toContain('su-permalink')
    expect(inLink).toContain('<h3 id="hacking-kit">')
    expect(holding).toContain('<h2 id="next-y">')
  })

  test('leaves everything else as it was', () => {
    const body = '<p>No heading <b>here</b></p><h4>Nor here</h4>'
    expect(anchorHeadings(body)).toBe(body)
  })
})
