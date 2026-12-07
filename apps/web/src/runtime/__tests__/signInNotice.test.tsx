/**
 * A sign-in that did not finish (`lib/auth/signInFailed.ts`): the Worker's
 * mark becomes one notice in the document's toaster, on an app route (whose
 * root mounts `ToasterMount`) and on a reference page (`../signInNotice.ts`),
 * and is taken away, so a reload says nothing.
 */

import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, render, screen } from '@testing-library/react'
import { ToasterMount } from '../../components/containers/Toaster'
import { SIGN_IN_FAILED } from '../../lib/auth/paths'
import { signInFailed, takeSignInFailed } from '../../lib/auth/signInFailed'
import { showSignInNotice } from '../signInNotice'

const NOTICE = 'Sign-in did not finish. Try again.'
const regions = () => document.body.querySelectorAll('section[aria-label^="Notifications"]')
const mark = () => {
  document.cookie = SIGN_IN_FAILED
}
const settle = () => act(async () => new Promise<void>((done) => setTimeout(done, 50)))

afterEach(() => {
  cleanup()
  takeSignInFailed()
})

describe('the mark', () => {
  test('is read among other cookies, once', () => {
    const doc = { cookie: `theme=dark; ${SIGN_IN_FAILED}; other=1` }
    expect(signInFailed(doc)).toBe(true)
    expect(takeSignInFailed(doc)).toBe(true)
    // What the page writes to take it away.
    expect(doc.cookie).toBe('su_sign_in=; Path=/; Max-Age=0')
  })

  test('is not there after a sign-in that finished, or one never tried', () => {
    expect(signInFailed({ cookie: '' })).toBe(false)
    expect(signInFailed({ cookie: 'su_sign_in=; su_session=abc' })).toBe(false)
    expect(takeSignInFailed({ cookie: 'x_su_sign_in=failed' })).toBe(false)
  })
})

describe('the notice', () => {
  test('an app route says it once as its toaster draws, and takes the mark away', async () => {
    mark()
    const first = render(<ToasterMount />)
    const notice = await screen.findByText(NOTICE)
    // A failed act is `toast.error` (K8).
    expect(notice.closest('[data-sonner-toast]')?.getAttribute('data-type')).toBe('error')
    expect(signInFailed()).toBe(false)

    // A reload: the toaster draws again and says nothing.
    first.unmount()
    render(<ToasterMount />)
    await settle()
    expect(screen.queryByText(NOTICE)).toBeNull()
  })

  test('with no mark, the toaster says nothing', async () => {
    render(<ToasterMount />)
    await settle()
    expect(regions()).toHaveLength(1)
    expect(screen.queryByText(NOTICE)).toBeNull()
  })

  test('a reference page draws a toaster for it, the one the page has', async () => {
    mark()
    await act(async () => {
      await showSignInNotice()
    })
    expect(await screen.findByText(NOTICE)).toBeTruthy()
    expect(regions()).toHaveLength(1)
    expect(signInFailed()).toBe(false)
  })
})
