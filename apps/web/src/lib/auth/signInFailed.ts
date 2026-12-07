/**
 * The page's half of a sign-in that did not finish (`signInMark.ts`): it reads
 * the mark as it loads and, only then, loads its one notice
 * (`runtime/signInNotice.ts`), which takes the mark away, so a reload says
 * nothing.
 */

import { SIGN_IN_FAILED } from './signInMark'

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
