#!/usr/bin/env bun
/**
 * workers-builds — the commands Cloudflare Workers Builds runs for our two
 * Workers (ADR-033 §4). The dashboard holds one line per command, each a call
 * to this file, so what a build does is reviewed here, in git:
 *
 *   su-srd          build     bun tools/workers-builds.ts build
 *                   deploy    bun tools/workers-builds.ts deploy
 *                   preview   bun tools/workers-builds.ts preview
 *   su-discord-bot  deploy    bun tools/workers-builds.ts deploy-bot
 *
 * - `build`: the site's one build. Its commit is `WORKERS_CI_COMMIT_SHA`;
 *   off `main` its origin is the branch's Preview, so every absolute link
 *   names the Preview (`VITE_SITE_ORIGIN`, `constants.ts`). The changelog is
 *   `main`'s history (ADR-041), so a shallow clone is deepened first.
 * - `deploy` (`main`): the shared database's migrations, `wrangler deploy`,
 *   then the production smoke list. A failed smoke fails the build.
 * - `preview` (any other branch): the Previews' database, then
 *   `wrangler preview` under the same name `build` derived, and a check that
 *   the Preview answers at the origin the build linked to.
 * - `deploy-bot`: the bot's `wrangler deploy`, then its slash commands, with
 *   the build's `DISCORD_TOKEN` variable.
 *
 * Builds hold Cloudflare's build token (`CLOUDFLARE_API_TOKEN`, D1 Edit
 * included); nothing here prints a secret.
 *
 * Usage: bun tools/workers-builds.ts <build|deploy|preview|deploy-bot>
 */

import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dir, '..')
const WEB = join(ROOT, 'apps/web')
const BOT = join(ROOT, 'apps/discord-bot')

/** The branch Workers Builds deploys to production. */
const PRODUCTION_BRANCH = 'main'

/** The site's Worker, and the account's workers.dev subdomain its Previews answer on. */
const WORKER = 'su-srd'
const WORKERS_DEV = 'alxjrvs.workers.dev'

/** A DNS label holds 63 characters; `-su-srd` takes seven of them. */
const NAME_MAX = 63 - `-${WORKER}`.length

/**
 * A branch's Preview name: a DNS label, so `<name>-su-srd.<subdomain>` is its
 * host and the build can link to it before it exists. The auth handoff
 * accepts any such host (`PREVIEW_HOST`, `worker/auth/index.ts`).
 */
export function previewName(branch: string): string {
  const name = branch
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, NAME_MAX)
    .replace(/-+$/, '')
  if (!name) throw new Error(`branch '${branch}' names no Preview`)
  return name
}

/** Where a Preview of that name answers. */
export function previewOrigin(name: string): string {
  return `https://${name}-${WORKER}.${WORKERS_DEV}`
}

type Env = Record<string, string | undefined>

/** The branch being built: Workers Builds names it, else git does. */
function branchOf(env: Env): string {
  return env.WORKERS_CI_BRANCH || git(['rev-parse', '--abbrev-ref', 'HEAD'])
}

/** The variables the site's build reads: its commit, and off `main` its Preview's origin. */
export function buildEnv(env: Env, branch: string, sha: string): Record<string, string> {
  return {
    VITE_COMMIT_REF: env.WORKERS_CI_COMMIT_SHA || sha,
    VITE_SITE_ORIGIN: branch === PRODUCTION_BRANCH ? '' : previewOrigin(previewName(branch)),
  }
}

function git(args: string[]): string {
  const proc = Bun.spawnSync(['git', ...args], { cwd: ROOT, stdout: 'pipe', stderr: 'inherit' })
  if (proc.exitCode !== 0) throw new Error(`git ${args.join(' ')} failed`)
  return proc.stdout.toString().trim()
}

/** Run a command with the build's output, failing the build when it fails. */
function run(cmd: string[], opts: { cwd?: string; env?: Env } = {}): void {
  console.log(`$ ${cmd.join(' ')}`)
  const proc = Bun.spawnSync(cmd, {
    cwd: opts.cwd ?? ROOT,
    env: { ...process.env, ...opts.env },
    stdout: 'inherit',
    stderr: 'inherit',
  })
  if (proc.exitCode !== 0) throw new Error(`${cmd.join(' ')} exited ${proc.exitCode}`)
}

/** The output of a command, or null when it fails. */
function read(cmd: string[], cwd: string): string | null {
  const proc = Bun.spawnSync(cmd, { cwd, stdout: 'pipe', stderr: 'pipe' })
  return proc.exitCode === 0 ? proc.stdout.toString() : null
}

/** The whole history, for the changelog page: a shallow clone renders only its last commits. */
function deepen(): void {
  if (git(['rev-parse', '--is-shallow-repository']) !== 'true') return
  run(['git', 'fetch', '--unshallow', '--no-tags', 'origin'])
}

function build(env: Env): void {
  deepen()
  const branch = branchOf(env)
  const vars = buildEnv(env, branch, git(['rev-parse', 'HEAD']))
  console.log(
    `Building ${branch} at ${vars.VITE_COMMIT_REF} for ${vars.VITE_SITE_ORIGIN || 'production'}`
  )
  run(['bun', '--filter', 'web', 'build'], { env: vars })
}

function refuseOff(branch: string, want: boolean, what: string): void {
  if ((branch === PRODUCTION_BRANCH) !== want) {
    throw new Error(
      `${what} runs ${want ? 'only on' : 'never on'} ${PRODUCTION_BRANCH} (this is ${branch})`
    )
  }
}

function deploy(env: Env): void {
  refuseOff(branchOf(env), true, 'deploy')
  run(['bun', 'tools/d1-migrate.ts', 'su-shared'])
  run(['bunx', 'wrangler', 'deploy'], { cwd: WEB })
  run(['bash', 'tools/smoke-production.sh'])
}

/** The names in `wrangler … secret list --json` output. */
export function secretNames(json: string): string[] {
  return (JSON.parse(json) as { name: string }[]).map((s) => s.name).sort()
}

/** The URL a `wrangler preview` output file reports, without its trailing slash. */
export function previewUrlOf(ndjson: string): string | null {
  let url: string | null = null
  for (const line of ndjson.split('\n')) {
    if (!line.trim()) continue
    const entry = JSON.parse(line) as { type?: string; preview_urls?: (string | { url: string })[] }
    const first = entry.type === 'preview' ? entry.preview_urls?.[0] : undefined
    if (first) url = (typeof first === 'string' ? first : first.url).replace(/\/+$/, '')
  }
  return url
}

function preview(env: Env): void {
  const branch = branchOf(env)
  refuseOff(branch, false, 'preview')
  const name = previewName(branch)
  run(['bun', 'tools/d1-migrate.ts', 'su-shared-preview'])

  // A Preview copies the base config's secrets when it is made, never after:
  // one made before a secret was added lacks it until it is made again.
  const own = read(['bunx', 'wrangler', 'preview', 'secret', 'list', '--name', name, '--json'], WEB)
  if (own !== null) {
    const base = read(
      ['bunx', 'wrangler', 'preview', 'base-config', 'secret', 'list', '--json'],
      WEB
    )
    const have = new Set(secretNames(own))
    const missing = base === null ? [] : secretNames(base).filter((s) => !have.has(s))
    if (missing.length > 0) {
      console.log(`${name} lacks ${missing.join(' ')}: recreating it.`)
      run(['bunx', 'wrangler', 'preview', 'delete', '--name', name, '-y'], { cwd: WEB })
    }
  }

  const out = join(mkdtempSync(join(tmpdir(), 'preview-')), 'preview.ndjson')
  const sha = (env.WORKERS_CI_COMMIT_SHA || git(['rev-parse', 'HEAD'])).slice(0, 12)
  run(['bunx', 'wrangler', 'preview', '--name', name, '--message', `${name}@${sha}`], {
    cwd: WEB,
    env: { WRANGLER_OUTPUT_FILE_PATH: out },
  })
  const url = previewUrlOf(readFileSync(out, 'utf8'))
  if (url !== previewOrigin(name)) {
    throw new Error(`the Preview is at ${url}, but its links were built for ${previewOrigin(name)}`)
  }
  console.log(`Preview: ${url} (the app: ${url}/build)`)
}

function deployBot(env: Env): void {
  refuseOff(branchOf(env), true, 'deploy-bot')
  if (!env.DISCORD_TOKEN) {
    throw new Error(
      'no DISCORD_TOKEN build variable, so the slash commands could not be registered'
    )
  }
  run(['bunx', 'wrangler', 'deploy'], { cwd: BOT })
  // The application id is public, written once in the bot's wrangler.jsonc.
  const id = readFileSync(join(BOT, 'wrangler.jsonc'), 'utf8').match(
    /"DISCORD_APPLICATION_ID":\s*"(\d+)"/
  )?.[1]
  if (!id) throw new Error('no DISCORD_APPLICATION_ID in apps/discord-bot/wrangler.jsonc')
  run(['bun', 'run', 'deploy-commands:global'], { cwd: BOT, env: { DISCORD_CLIENT_ID: id } })
}

const COMMANDS: Record<string, (env: Env) => void> = {
  build,
  deploy,
  preview,
  'deploy-bot': deployBot,
}

export function cli(
  argv: readonly string[] = process.argv.slice(2),
  env: Env = process.env
): number {
  const command = COMMANDS[argv[0] ?? '']
  if (!command) {
    console.error(`usage: bun tools/workers-builds.ts <${Object.keys(COMMANDS).join('|')}>`)
    return 2
  }
  try {
    command(env)
    return 0
  } catch (error) {
    console.error(`FATAL: ${(error as Error).message}`)
    return 1
  }
}

if (import.meta.main) process.exit(cli())
