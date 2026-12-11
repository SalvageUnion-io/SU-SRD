import { afterAll, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { findExtractDir, LAYER_DIR } from '../rulesExtract'

/** `tools/rulesExtract.ts`: where SU's rules extract is found, on the kit. */

const root = mkdtempSync(join(tmpdir(), 'rules-extract-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('findExtractDir', () => {
  test('RULES_EXTRACT_DIR wins when it exists', () => {
    const dir = join(root, 'given')
    mkdirSync(dir)
    expect(findExtractDir({ RULES_EXTRACT_DIR: dir })).toBe(dir)
  })

  const repo = join(root, 'SalvageUnion-io')
  const sibling = join(root, 'su-rules', 'extracted')
  mkdirSync(repo)
  mkdirSync(sibling, { recursive: true })

  test('a sibling su-rules checkout is found', () => {
    expect(findExtractDir({}, repo)).toBe(sibling)
  })

  test('a RULES_EXTRACT_DIR that does not exist falls through to the other places', () => {
    expect(findExtractDir({ RULES_EXTRACT_DIR: join(root, 'nowhere') }, repo)).toBe(sibling)
  })
})

test('the raw layer is written beside the flow layer, one subdirectory down', () => {
  expect(LAYER_DIR).toEqual({ flow: '.', raw: 'raw' })
})
