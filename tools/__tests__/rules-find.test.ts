import { afterAll, afterEach, describe, expect, spyOn, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  findHits,
  joinBrokenHyphens,
  joinWraps,
  main,
  snippets,
  sources,
  termPattern,
} from '../rules-find'

const temps: string[] = []
afterAll(() => {
  for (const t of temps) rmSync(t, { recursive: true, force: true })
})

/** An extract directory: file name to its pages. */
function extract(files: Record<string, string[]>, raw: Record<string, string[]> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), 'rules-find-'))
  temps.push(dir)
  const write = (path: string, pages: string[]) =>
    writeFileSync(path, pages.map((p, i) => `<!-- page ${i + 1} -->\n${p}`).join('\n\n'))
  for (const [name, pages] of Object.entries(files)) write(join(dir, name), pages)
  mkdirSync(join(dir, 'raw'))
  for (const [name, pages] of Object.entries(raw)) write(join(dir, 'raw', name), pages)
  return dir
}

describe('joinWraps', () => {
  test('joins wrapped lines, folds typography, rejoins a split word', () => {
    expect(joinWraps('your Mech’s Heat\nCapacity is 10.\nIt compen-\nsates')).toBe(
      "your Mech's Heat Capacity is 10. It compensates"
    )
  })

  test('keeps the hyphen of a compound split at a line end', () => {
    expect(joinWraps('a Mech-\nTech roll')).toBe('a Mech-Tech roll')
  })
})

describe('termPattern', () => {
  test('matches across a wrap, by prefix, in any case', () => {
    const page = joinWraps('take you over your Heat\nCapacity. HEAT CAP. 7')
    expect(page.match(termPattern('heat cap'))).toEqual(['Heat Cap', 'HEAT CAP'])
  })

  test('matches at a word start only', () => {
    expect('Heat'.match(termPattern('eat'))).toBeNull()
    expect('display'.match(termPattern('SP'))).toBeNull()
    expect('Heat Capacity'.match(termPattern('heat cap'))).toEqual(['Heat Cap'])
  })

  test('escapes regex characters in the term', () => {
    expect('Cargo Cap. 6'.match(termPattern('Cap. 6'))).toEqual(['Cap. 6'])
    expect('Cap 66'.match(termPattern('Cap. 6'))).toBeNull()
  })
})

describe('snippets', () => {
  test('widens a cut to whole words and marks it', () => {
    const text = 'one two three Heat Capacity four five six'
    expect(snippets(text, termPattern('heat'), 3)).toEqual(['…three Heat Capacity…'])
  })

  test('merges hits whose context overlaps; keeps distant hits apart', () => {
    const text = `Heat a Heat ${'x '.repeat(40)}Heat`
    expect(snippets(text, termPattern('heat'), 5)).toHaveLength(2)
  })

  test('no hit, no snippet', () => {
    expect(snippets('nothing here', termPattern('heat'))).toEqual([])
  })
})

describe('sources', () => {
  const files = [
    'Salvage Union Digital Edition 2.0a.txt',
    'Salvage Union Digital Edition 2.0.txt',
    'False Flag Digital Edition 2.0a.txt',
    'We Were Here First Digital Edition 2.0.txt',
    'SUSS Core Rulebook 1.1.txt',
    'Leyline Changelog Errata.txt',
  ]

  test('defaults to the latest edition of each book, when it is 2.0a', () => {
    expect(sources(files, false)).toEqual([
      { label: 'Core Book', file: 'Salvage Union Digital Edition 2.0a.txt' },
      { label: 'False Flag', file: 'False Flag Digital Edition 2.0a.txt' },
      { label: 'Errata', file: 'Leyline Changelog Errata.txt' },
    ])
  })

  test('--all takes every text, labelled by file name', () => {
    expect(sources(files, true).map((s) => s.label)).toEqual(files.map((f) => f.slice(0, -4)))
  })
})

describe('findHits', () => {
  const core = 'Salvage Union Digital Edition 2.0a.txt'

  test('cites each hit by book and page', () => {
    const dir = extract({ [core]: ['no hit', 'over your Heat\nCapacity.'] })
    expect(findHits(dir, [{ label: 'Core Book', file: core }], 'heat capacity')).toEqual([
      'Core Book p.2: over your Heat Capacity.',
    ])
  })

  test('reads a text with no page markers as page 1', () => {
    const dir = extract({})
    const errata = 'Leyline Changelog Errata.txt'
    writeFileSync(join(dir, errata), 'Pg.109: Removed Comms Module from Butcher Pattern Thresher.')
    expect(findHits(dir, [{ label: 'Errata', file: errata }], 'butcher pattern')).toEqual([
      'Errata p.1: Pg.109: Removed Comms Module from Butcher Pattern Thresher.',
    ])
  })

  test('reads the raw layer when asked, the flow layer when there is none', () => {
    const errata = 'Leyline Changelog Errata.txt'
    const dir = extract(
      { [core]: ['Heat Check\ninterleaved'], [errata]: ['a Heat Check'] },
      { [core]: ['the Heat Check'] }
    )
    const searched = [
      { label: 'Core Book', file: core },
      { label: 'Errata', file: errata },
    ]
    expect(findHits(dir, searched, 'heat check', 'raw')).toEqual([
      'Core Book p.1: the Heat Check',
      'Errata p.1: a Heat Check',
    ])
  })
})

describe('main', () => {
  const core = 'Salvage Union Digital Edition 2.0a.txt'
  const old = 'Salvage Union Digital Edition 2.0.txt'

  afterEach(() => {
    process.exitCode = 0
  })

  /** Runs the command against `dir`, returning what it printed and its exit code. */
  function run(args: string[], dir: string | undefined) {
    const out = spyOn(console, 'log').mockImplementation(() => undefined)
    const err = spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      process.exitCode = 0
      main(args, () => dir)
      return {
        out: out.mock.calls.map((c) => String(c[0])),
        err: err.mock.calls.map((c) => String(c[0])),
        code: process.exitCode,
      }
    } finally {
      out.mockRestore()
      err.mockRestore()
    }
  }

  test('prints each hit, then a summary naming the books searched', () => {
    const dir = extract({ [core]: ['no hit', 'over your Heat\nCapacity.'], [old]: ['Heat Cap'] })
    const { out, code } = run(['heat', 'cap'], dir)
    expect(code).toBe(0)
    expect(out[0]).toBe('Core Book p.2: over your Heat Capacity.')
    expect(out[1]).toContain(
      '1 hit for "heat cap" in Core Book = Salvage Union Digital Edition 2.0a'
    )
    expect(out[1]).toContain('(flow layer,')
    expect(out[1]).toContain('--all searches every edition.')
  })

  test('--all searches every text; --raw reads the raw layer', () => {
    const dir = extract(
      { [core]: ['Heat Check'], [old]: ['a Heat Check'] },
      { [core]: ['the Heat Check'] }
    )
    const { out } = run(['heat', 'check', '--all', '--raw'], dir)
    expect(out.slice(0, 2).sort()).toEqual([
      'Salvage Union Digital Edition 2.0 p.1: a Heat Check',
      'Salvage Union Digital Edition 2.0a p.1: the Heat Check',
    ])
    expect(out[2]).toContain('2 hits for "heat check" in 2 texts (raw layer,')
    expect(out[2]).not.toContain('--all searches')
  })

  test('--limit caps the hits shown and says how to see them all', () => {
    const dir = extract({ [core]: ['Heat one', 'Heat two', 'Heat three'] })
    const { out } = run(['heat', '--limit=2'], dir)
    expect(out.slice(0, 2)).toEqual(['Core Book p.1: Heat one', 'Core Book p.2: Heat two'])
    expect(out[2]).toContain('3 hits')
    expect(out[2]).toContain('Showing 2: --limit=0 prints all.')
    expect(run(['heat', '--limit=0'], dir).out).toHaveLength(4)
  })

  test.each([
    [[]],
    [['--all']],
    [['heat', '--frob']],
    [['heat', '--limit=-1']],
    [['heat', '--limit=two']],
    [['\u00ad']],
  ])('refuses %p with the usage line', (args) => {
    const { out, err, code } = run(args, extract({ [core]: ['Heat'] }))
    expect(code).toBe(1)
    expect(err[0]).toStartWith('Usage: bun run rules:find')
    expect(out).toEqual([])
  })

  test('cites no page for text before the first page marker', () => {
    const dir = extract({})
    writeFileSync(join(dir, core), 'Heat preface\n<!-- page 1 -->\nHeat Cap')
    const { out } = run(['heat'], dir)
    expect(out[0]).toBe('Core Book p.1: Heat Cap')
    expect(out[1]).toContain('1 hit for "heat"')
  })

  test('says where to get the extract when there is none', () => {
    const { err, code } = run(['heat'], undefined)
    expect(code).toBe(1)
    expect(err[0]).toContain('No rules extract')
  })
})

describe('joinBrokenHyphens', () => {
  test('rejoins a word split across a blank line, and keeps a compound hyphen', () => {
    expect(joinWraps(joinBrokenHyphens('it compen-\n\nsates a Mech-\n\nTech roll'))).toBe(
      'it compensates a Mech-Tech roll'
    )
  })

  test('never pulls a page marker into a word', () => {
    const text = 'Mech-\n\n<!-- page 2 -->\nTech'
    expect(joinBrokenHyphens(text)).toBe(text)
  })
})
