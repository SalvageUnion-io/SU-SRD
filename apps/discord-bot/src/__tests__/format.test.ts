/**
 * Pure shaping helpers — no Discord objects needed.
 */
import { describe, expect, test } from 'bun:test'
import { ROLL_ATTRIBUTION } from '../format'

describe('roll attribution', () => {
  test('is the family credit line: RANDSUM for the dice, and JRVS.works', () => {
    expect(ROLL_ATTRIBUTION).toBe(
      'Rolls by [RANDSUM](https://randsum.dev) · [JRVS.works](https://jrvs.works)'
    )
  })
})
