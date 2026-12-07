/**
 * signInNotice — a reference page's toaster for a sign-in that did not finish
 * (`lib/auth/signInFailed.ts`). The app's root always draws the document's one
 * toaster; a reference page draws one only where an island toasts, and only
 * once a reader reaches for it. So the client entry loads this chunk when the
 * mark is on the page, and it asks for the toaster (`ToasterMount`), which
 * says the notice as it draws.
 *
 * React and the toaster are imported inside the call, so the client entry
 * names this one small chunk and nothing behind it.
 */

/** Draws the toaster; the answer takes it down again (a test's use). */
export async function showSignInNotice(doc: Document = document): Promise<() => void> {
  const [{ createElement }, { createRoot }, { ToasterMount }] = await Promise.all([
    import('react'),
    import('react-dom/client'),
    import('../components/containers/Toaster'),
  ])
  // The toast region is fixed, so its host's place in the page does not show.
  const host = doc.body.appendChild(doc.createElement('div'))
  const root = createRoot(host)
  root.render(createElement(ToasterMount))
  return () => {
    root.unmount()
    host.remove()
  }
}
