import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Highlight } from '../Highlight'

const html = (text: string, query?: string) =>
  renderToStaticMarkup(<Highlight text={text} query={query} />)

describe('Highlight', () => {
  test('marks every word the reader typed, ignoring case, keeping the name’s', () => {
    expect(html('Heavy Machine Gun', 'machine gun')).toBe(
      '<span>Heavy <mark class="su-mark">Machine</mark> <mark class="su-mark">Gun</mark></span>'
    )
    expect(html('Mule', 'MU')).toBe('<span><mark class="su-mark">Mu</mark>le</span>')
  })

  test('the name as it is with no query or no match, and a query’s symbols taken literally', () => {
    expect(html('Mule')).toBe('Mule')
    expect(html('Mule', '  ')).toBe('Mule')
    expect(html('Mule', 'zz')).toBe('Mule')
    expect(html('.50 Cal (x)', '(x)')).toBe('<span>.50 Cal <mark class="su-mark">(x)</mark></span>')
  })
})
