/**
 * Every owner ruling on game data holds in the data (`dataRulings.ts`): a
 * ruled value cannot drift or be put back without the ruling changing too.
 */
import { describe, expect, test } from 'bun:test'
import { DATA_RULINGS } from '../dataRulings'
import { SalvageUnionReference } from '../index'

/** Every `schemaEntities` name a guide lists, in any step. */
function listedBy(guide: unknown): Set<string> {
  const out = new Set<string>()
  const walk = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(walk)
    else if (node && typeof node === 'object')
      for (const [key, value] of Object.entries(node)) {
        if (key === 'schemaEntities' && Array.isArray(value))
          for (const name of value) out.add(String(name))
        else walk(value)
      }
  }
  walk(guide)
  return out
}

describe('owner data rulings', () => {
  test('each ruling cites the book and its date', () => {
    for (const ruling of DATA_RULINGS) {
      expect(ruling.cites.length).toBeGreaterThan(0)
      expect(ruling.ruled).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(ruling.records.length).toBeGreaterThan(0)
    }
  })

  for (const ruling of DATA_RULINGS)
    test(`the data holds: ${ruling.summary}`, () => {
      for (const { schema, name, holds } of ruling.records) {
        const entity = SalvageUnionReference.getByNameIn(schema as never, name) as
          | Record<string, unknown>
          | undefined
        if (!entity) throw new Error(`${schema} "${name}" is missing`)
        for (const [field, value] of Object.entries(holds)) {
          if (field === 'notListed') expect(listedBy(entity).has(String(value))).toBe(false)
          else expect(entity[field]).toEqual(value)
        }
      }
    })
})
