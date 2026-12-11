import { useEffect, useState } from 'react'
import { widthAtLeast } from '../../design/breakpoint'
import { documentToaster, placeToasts } from './toast'
import { usePlayToasts, useToastsOnTop } from './toastPlacement'

/** A dialog that is open: its head (title, close) stands at the top. */
const DIALOG = '[role="dialog"], [role="alertdialog"]'

/** A phone, below the ladder's first rung (chrome K2). */
const PHONE = `not ${widthAtLeast('sm')}`

/**
 * Whether a dialog is open on a phone (r7 A4): its toasts then stand at the
 * foot, clear of its title and close. Read off the document, as every dialog
 * portals into it, so no dialog has to tell the toaster.
 */
function useDialogOnPhone(): boolean {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || typeof window.matchMedia !== 'function') return
    const phone = window.matchMedia(PHONE)
    // A mutation record batch arrives once per task: one look a batch.
    const read = () => setOpen(phone.matches && document.querySelector(DIALOG) !== null)
    const watch = new MutationObserver(read)
    watch.observe(document.body, { childList: true, subtree: true })
    phone.addEventListener('change', read)
    read()
    return () => {
      watch.disconnect()
      phone.removeEventListener('change', read)
    }
  }, [])
  return open
}

/**
 * The toast region, as configured: the document's one `st-toaster`
 * (`toast.ts` makes it), told where to stand. Render it only through
 * `ToasterMount`, which keeps it to one per document (chrome K5). Its own
 * module, loaded when a toaster first mounts, so a reference page's islands
 * never ship the kit's toaster until one draws. It draws nothing itself: the
 * toaster is fixed, so its place in the tree would not show.
 */
export function Toaster(): null {
  // A phone's Play screen holds its toasts at the top, under its bar, off its controls (r2 C4, r3 H2).
  // A dialog's head is never under a toast (r7 A4): over one, a phone's toasts stand at the foot.
  const overDialog = useDialogOnPhone()
  const onTop = useToastsOnTop() && !overDialog
  // Play's: bottom left (r6 A3).
  const play = usePlayToasts()
  const position = onTop ? 'top-center' : play ? 'bottom-left' : 'bottom-right'
  // The region goes in as it mounts, empty, so it has settled by the first toast (read out).
  useEffect(() => {
    documentToaster()
  }, [])
  useEffect(() => {
    placeToasts(position)
  }, [position])
  return null
}
