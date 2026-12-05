import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test'
import {
  buildEnv,
  cli,
  previewName,
  previewOrigin,
  previewUrlOf,
  secretNames,
} from '../workers-builds'

describe('previewName', () => {
  it('makes a branch a DNS label', () => {
    expect(previewName('claude/project-thread-48l9jd')).toBe('claude-project-thread-48l9jd')
    expect(previewName('su-io-4.5')).toBe('su-io-4-5')
    expect(previewName('Feature/Big__Thing-')).toBe('feature-big-thing')
  })

  it('fits the host label with the Worker name, never ending in a dash', () => {
    const name = previewName(`${'a'.repeat(55)}/b`)
    expect(`${name}-su-srd`.length).toBeLessThanOrEqual(63)
    expect(name.endsWith('-')).toBe(false)
  })

  it('refuses a branch that names nothing', () => {
    expect(() => previewName('///')).toThrow()
  })
})

describe('buildEnv', () => {
  it('builds main for production', () => {
    expect(buildEnv({ WORKERS_CI_COMMIT_SHA: 'abc' }, 'main', 'local')).toEqual({
      VITE_COMMIT_REF: 'abc',
      VITE_SITE_ORIGIN: '',
    })
  })

  it('builds any other branch for its own Preview', () => {
    expect(buildEnv({}, 'claude/x', 'local')).toEqual({
      VITE_COMMIT_REF: 'local',
      VITE_SITE_ORIGIN: 'https://claude-x-su-srd.alxjrvs.workers.dev',
    })
    expect(previewOrigin('claude-x')).toBe('https://claude-x-su-srd.alxjrvs.workers.dev')
  })
})

describe("wrangler's output", () => {
  it('reads the last Preview URL, in either shape', () => {
    const out = [
      JSON.stringify({ type: 'wrangler-session' }),
      JSON.stringify({ type: 'preview', preview_urls: ['https://old-su-srd.x.workers.dev/'] }),
      JSON.stringify({
        type: 'preview',
        preview_urls: [{ url: 'https://a-su-srd.x.workers.dev/' }],
      }),
      '',
    ].join('\n')
    expect(previewUrlOf(out)).toBe('https://a-su-srd.x.workers.dev')
    expect(previewUrlOf('')).toBeNull()
  })

  it('lists secret names', () => {
    expect(secretNames('[{"name":"B","type":"secret_text"},{"name":"A"}]')).toEqual(['A', 'B'])
  })
})

describe('cli', () => {
  // Each refusal is printed for the build log; keep it out of the run's output.
  let logged: ReturnType<typeof spyOn>
  beforeEach(() => {
    logged = spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => logged.mockRestore())

  it('names its commands when given none', () => {
    expect(cli([], {})).toBe(2)
  })

  it('never deploys off main, nor previews main', () => {
    expect(cli(['deploy'], { WORKERS_CI_BRANCH: 'claude/x' })).toBe(1)
    expect(cli(['deploy-bot'], { WORKERS_CI_BRANCH: 'claude/x' })).toBe(1)
    expect(cli(['preview'], { WORKERS_CI_BRANCH: 'main' })).toBe(1)
  })

  it('refuses to ship the bot without its token', () => {
    expect(cli(['deploy-bot'], { WORKERS_CI_BRANCH: 'main' })).toBe(1)
  })
})
