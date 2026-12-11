#!/usr/bin/env bun
/**
 * workers-builds — the commands Cloudflare Workers Builds runs for our two
 * Workers (ADR-033 §4), on the kit's `@srdtown/gates/workers-builds`. The dashboard holds one line per command, each a call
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
 *   the Preview answers at the origin the build linked to. A Preview missing
 *   one of the base config's secrets is remade; if the base config's secrets
 *   can't be listed, the build fails rather than guess.
 * - `deploy-bot`: the bot's `wrangler deploy`, then its slash commands, with
 *   the build's `DISCORD_TOKEN` variable.
 *
 * Builds hold Cloudflare's build token (`CLOUDFLARE_API_TOKEN`, D1 Edit
 * included); nothing here prints a secret.
 *
 * Usage: bun tools/workers-builds.ts <build|deploy|preview|deploy-bot>
 */

import { join, resolve } from 'node:path'
import type { BuildEnv, Shell } from '@srdtown/gates/workers-builds'
import {
  branchOf,
  commitOf,
  deployPreview,
  previewName as kitPreviewName,
  previewOrigin as kitPreviewOrigin,
  nodeShell,
  onlyOn,
  workersBuilds,
} from '@srdtown/gates/workers-builds'

export type { Shell }

const ROOT = resolve(import.meta.dir, '..')
const WEB = join(ROOT, 'apps/web')
const BOT = join(ROOT, 'apps/discord-bot')

/** The branch Workers Builds deploys to production. */
const PRODUCTION_BRANCH = 'main'

/** The site's Worker, and the account's workers.dev subdomain its Previews answer on. */
const WORKER = 'su-srd'
const WORKERS_DEV = 'alxjrvs.workers.dev'

/**
 * A branch's Preview name: a DNS label, so `<name>-su-srd.<subdomain>` is its
 * host and the build can link to it before it exists. The auth handoff
 * accepts any such host (`PREVIEW_SUFFIX`, `worker/auth/index.ts`).
 */
export const previewName = (branch: string): string => kitPreviewName(branch, WORKER)

/** Where a Preview of that name answers. */
export const previewOrigin = (name: string): string => kitPreviewOrigin(name, WORKER, WORKERS_DEV)

/** The real one: processes run from the repo root. */
export const SHELL: Shell = nodeShell(ROOT)

/** The variables the site's build reads: its commit, and off `main` its Preview's origin. */
export function buildEnv(env: BuildEnv, branch: string, sha: string): Record<string, string> {
  return {
    VITE_COMMIT_REF: env.WORKERS_CI_COMMIT_SHA || sha,
    VITE_SITE_ORIGIN: branch === PRODUCTION_BRANCH ? '' : previewOrigin(previewName(branch)),
  }
}

function git(sh: Shell, args: string[]): string {
  const out = sh.read(['git', ...args])
  if (out === null) throw new Error(`git ${args.join(' ')} failed`)
  return out.trim()
}

function build(env: BuildEnv, sh: Shell): void {
  // The whole history, for the changelog page: a shallow clone renders only its last commits.
  if (git(sh, ['rev-parse', '--is-shallow-repository']) === 'true') {
    sh.run(['git', 'fetch', '--unshallow', '--no-tags', 'origin'])
  }
  const branch = branchOf(env, sh)
  const vars = buildEnv(env, branch, git(sh, ['rev-parse', 'HEAD']))
  console.log(
    `Building ${branch} at ${vars.VITE_COMMIT_REF} for ${vars.VITE_SITE_ORIGIN || 'production'}`
  )
  sh.run(['bun', '--filter', 'web', 'build'], { env: vars })
}

function deploy(env: BuildEnv, sh: Shell): void {
  onlyOn(branchOf(env, sh), PRODUCTION_BRANCH, true, 'deploy')
  sh.run(['bun', 'tools/d1-migrate.ts', 'su-shared'])
  sh.run(['bunx', 'wrangler', 'deploy'], { cwd: WEB })
  sh.run(['bash', 'tools/smoke-production.sh'])
}

function preview(env: BuildEnv, sh: Shell): void {
  const branch = branchOf(env, sh)
  onlyOn(branch, PRODUCTION_BRANCH, false, 'preview')
  const name = previewName(branch)
  sh.run(['bun', 'tools/d1-migrate.ts', 'su-shared-preview'])
  const url = deployPreview(sh, {
    name,
    commit: commitOf(env, sh),
    cwd: WEB,
    origin: previewOrigin(name),
  })
  console.log(`Preview: ${url} (the app: ${url}/build)`)
}

function deployBot(env: BuildEnv, sh: Shell): void {
  onlyOn(branchOf(env, sh), PRODUCTION_BRANCH, true, 'deploy-bot')
  if (!env.DISCORD_TOKEN) {
    throw new Error(
      'no DISCORD_TOKEN build variable, so the slash commands could not be registered'
    )
  }
  sh.run(['bunx', 'wrangler', 'deploy'], { cwd: BOT })
  // The application id is public, written once in the bot's wrangler.jsonc.
  const id = sh.file(join(BOT, 'wrangler.jsonc')).match(/"DISCORD_APPLICATION_ID":\s*"(\d+)"/)?.[1]
  if (!id) throw new Error('no DISCORD_APPLICATION_ID in apps/discord-bot/wrangler.jsonc')
  sh.run(['bun', 'run', 'deploy-commands:global'], { cwd: BOT, env: { DISCORD_CLIENT_ID: id } })
}

const run = workersBuilds(
  { build, deploy, preview, 'deploy-bot': deployBot },
  { script: 'bun tools/workers-builds.ts' }
)

export function cli(
  argv: readonly string[] = process.argv.slice(2),
  env: BuildEnv = process.env,
  sh: Shell = SHELL
): number {
  return run(argv, env, sh)
}

if (import.meta.main) process.exit(cli())
