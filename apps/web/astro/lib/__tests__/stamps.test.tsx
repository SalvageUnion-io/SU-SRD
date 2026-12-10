/**
 * `renderStamps`: the footer's stamps reach a reference page with their
 * shadow roots filled in, since the page loads no script that would draw them.
 */

import { describe, expect, it } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Footer } from '../../../src/components/app'
import { renderStamps } from '../stamps'

const footer = (): string =>
  renderToStaticMarkup(<Footer links={[]} poweredBySalvageUrl="/mark.webp" />)

describe('renderStamps', () => {
  it('fills in both stamps the footer draws, with their links', async () => {
    const html = await renderStamps(footer())
    for (const [tag, href] of [
      ['st-jrvs-works-stamp', 'https://jrvs.works'],
      ['randsum-rolls-by', 'https://randsum.dev'],
    ] as const) {
      const at = html.indexOf(`<${tag}`)
      expect(at).toBeGreaterThan(-1)
      const element = html.slice(at, html.indexOf(`</${tag}>`, at))
      expect(element).toContain('<template shadowroot')
      expect(element).toContain(`href="${href}"`)
    }
  })

  it('leaves no Lit hydration markers behind', async () => {
    expect(await renderStamps(footer())).not.toMatch(/<!--\/?lit-|<\?lit\$/)
  })

  it('leaves markup without stamps as it was', async () => {
    expect(await renderStamps('<p>No stamps</p>')).toBe('<p>No stamps</p>')
  })
})
