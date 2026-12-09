import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { CharactersLeft } from '../CharactersLeft'

describe('CharactersLeft', () => {
  test('says nothing while there is plenty of room', () => {
    render(<CharactersLeft length={100} max={280} />)
    expect(screen.getByRole('status').textContent).toBe('')
  })

  test('counts down in the last tenth, and never fewer than the last 10', () => {
    const { rerender } = render(<CharactersLeft length={260} max={280} />)
    expect(screen.getByRole('status').textContent).toBe('20 characters left')
    rerender(<CharactersLeft length={279} max={280} />)
    expect(screen.getByRole('status').textContent).toBe('1 character left')
    rerender(<CharactersLeft length={72} max={80} />)
    expect(screen.getByRole('status').textContent).toBe('8 characters left')
  })
})
