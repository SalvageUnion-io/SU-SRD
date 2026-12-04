import { describe, expect, test } from 'bun:test'
import { mayBindChannel } from '../discord'

describe('mayBindChannel (ADR-068 §6)', () => {
  test('the Mediator, never the Organiser or a player alone', () => {
    expect(mayBindChannel({ mediator: true, organizer: false })).toBe(true)
    expect(mayBindChannel({ mediator: true, organizer: true })).toBe(true)
    expect(mayBindChannel({ mediator: false, organizer: true })).toBe(false)
    expect(mayBindChannel({ mediator: false, organizer: false })).toBe(false)
  })
})
