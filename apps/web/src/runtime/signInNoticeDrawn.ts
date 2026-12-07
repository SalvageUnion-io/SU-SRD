/**
 * signInNoticeDrawn — a reference page's notice of a sign-in that did not
 * finish. Such a page draws a toaster only where an island toasts, so this
 * draws one for the notice. A chunk only a page carrying the mark loads.
 */

import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { ToasterMount } from '../components/containers/Toaster'
import { saySignInNotice } from './signInNotice'

/** Draws the toaster and says the notice; the answer takes the toaster down (a test's use). */
export async function drawSignInNotice(doc: Document = document): Promise<() => void> {
  // The toast region is fixed, so its host's place in the page does not show.
  const host = doc.body.appendChild(doc.createElement('div'))
  const root = createRoot(host)
  root.render(createElement(ToasterMount))
  await saySignInNotice(doc)
  return () => {
    root.unmount()
    host.remove()
  }
}
