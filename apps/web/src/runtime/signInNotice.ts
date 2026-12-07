/**
 * signInNotice — the app's one notice of a sign-in that did not finish
 * (`lib/auth/signInFailed.ts`), in the toaster its root always draws.
 *
 * The app's entry imports it outright: a chunk of its own would split the
 * catalogue and the toaster out of the chunks every route already loads.
 */

import { toast } from 'sonner'
import { takeSignInFailed } from '../lib/auth/signInFailed'
import { containersCopy } from '../messages/components-containers'

/** How long the notice stays: it arrives with the page, not under a press. */
const SIGN_IN_NOTICE_MS = 8000
const SHOWN = '[data-sonner-toast]'
const WAIT_MS = 50
const WAITS = 100

/** Says the notice once, where the page carries the mark, and takes the mark away. */
export async function saySignInNotice(doc: Document = document): Promise<void> {
  if (!takeSignInFailed(doc)) return
  // Sonner shows only what is said once its toaster listens, and the toaster
  // is itself loaded late: say it under one id until it stands.
  for (let i = 0; i < WAITS && !doc.querySelector(SHOWN); i++) {
    // A failed act is `toast.error` (K8).
    toast.error(containersCopy('signInDidNotFinish'), {
      id: 'sign-in-failed',
      duration: SIGN_IN_NOTICE_MS,
    })
    await new Promise<void>((done) => setTimeout(done, WAIT_MS))
  }
}
