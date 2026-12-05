import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * §1.8 signed in: the home's Welcome back doors take the place of the site's
 * name and its two actions, never stand under them. The page is one HTML for
 * every reader, so this is the stylesheet's (`front.css`) under
 * `html[data-srd-signed-in]`.
 */
const css = readFileSync(join(import.meta.dir, '..', 'partials', 'front.css'), 'utf8')

/** The declarations of the rule whose selector is exactly the given text. */
function rule(selector: string): string {
  const at = css.indexOf(`${selector} {`)
  expect(at).not.toBe(-1)
  return css.slice(at, css.indexOf('}', at))
}

describe('the signed-in home (§1.8)', () => {
  test('shows the Welcome back doors', () => {
    expect(rule('html[data-srd-signed-in] .su-front__show-yours')).toContain('display: flex')
  })

  test('takes Start building and Look something up out of the head', () => {
    expect(rule('html[data-srd-signed-in] .su-front__show-fixed')).toContain('display: none')
  })

  test('hides the name from sight, keeping it the announced h1', () => {
    const name = rule('html[data-srd-signed-in] .su-front__show-name')
    expect(name).toContain('clip-path: inset(50%)')
    expect(name).toContain('position: absolute')
    expect(name).not.toContain('display: none')
  })

  test('puts the doors where the name stood, no gap before them', () => {
    expect(rule('html[data-srd-signed-in] .su-front__show-brand')).toContain('display: contents')
  })
})
