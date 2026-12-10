import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { Tooltip } from '../Tooltip'

describe('Tooltip', () => {
  test('an element trigger renders as itself', () => {
    const { container } = render(
      <Tooltip content="More">
        <button type="button">Max</button>
      </Tooltip>
    )
    expect(container.querySelector('button')?.textContent).toBe('Max')
  })

  test('a text trigger is wrapped in a span, so the words describe an element', () => {
    const { container } = render(<Tooltip content="More">plain words</Tooltip>)
    expect(container.querySelector('span')?.textContent).toBe('plain words')
  })

  test('is the kit tooltip in SU look, its words on the element', () => {
    const { container } = render(
      <Tooltip content="Starts at full">
        <b>9</b>
      </Tooltip>
    )
    const host = container.querySelector('st-tooltip')
    expect(host?.classList.contains('su-tooltip')).toBe(true)
    expect((host as (Element & { text?: string }) | null)?.text ?? host?.getAttribute('text')).toBe(
      'Starts at full'
    )
  })
})
