/**
 * The page's half of a sign-in that did not finish: the Worker's `callback`
 * sends the player back where they were, signed out, with a mark in a cookie
 * (`SIGN_IN_FAILED`). The page's one toaster says so once, as it first draws
 * (`SonnerToaster.tsx`), and takes the mark away, so a reload says nothing.
 *
 * No imports but the mark's name: a reference page asks `signInFailed` at
 * page load (`runtime/islands.client.ts`).
 */

import { SIGN_IN_FAILED } from './paths'

type Cookies = Pick<Document, 'cookie'>

/** Whether a failed sign-in's mark is on this page. */
export function signInFailed(doc: Cookies = document): boolean {
  return doc.cookie.split('; ').includes(SIGN_IN_FAILED)
}

/** Reads the mark and takes it away: true once for each failed sign-in. */
export function takeSignInFailed(doc: Cookies = document): boolean {
  if (!signInFailed(doc)) return false
  doc.cookie = `${SIGN_IN_FAILED.split('=')[0]}=; Path=/; Max-Age=0`
  return true
}
