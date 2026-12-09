/**
 * A table keeps its head (L11): a Ledger's head strip and an open Ledger's
 * head row stick to the top of the view with their own paint, and a Ledger's
 * frame clips rather than scrolls, so the head can stick.
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = (file: string) => readFileSync(join(import.meta.dir, '..', 'partials', file), 'utf8')

function ruleOf(css: string, selector: string): string {
  const at = css.indexOf(`${selector} {`)
  if (at < 0) throw new Error(`no rule for ${selector}`)
  return css.slice(at, css.indexOf('}', at))
}

describe('a table keeps its head', () => {
  test('the Ledger head strip sticks, in the band’s paint', () => {
    const rule = ruleOf(read('ledger.css'), '.su-ledger__head > th')
    expect(rule).toContain('position: sticky;')
    expect(rule).toContain('top: 0;')
    expect(rule).toContain('background: inherit;')
  })

  test('the open Ledger head row sticks, on its ground', () => {
    const rule = ruleOf(read('open-ledger.css'), '.su-open thead th')
    expect(rule).toContain('position: sticky;')
    expect(rule).toContain('background-color: var(--su-ground);')
  })

  test('a Ledger’s frame clips, never scrolls', () => {
    const rule = ruleOf(read('entity-forms.css'), '.su-ledger .su-entity-compact__frame')
    expect(rule).toContain('overflow: clip;')
  })
})
