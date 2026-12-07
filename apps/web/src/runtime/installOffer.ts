/**
 * installOffer — holds the browser's install offer for the page foot's
 * "Install app" control, and spends it on a press (`./installPrompt.ts`, which
 * says when this loads).
 *
 * While an offer is held the root element carries `data-install`, which is
 * what draws the control (`footer.css`): the foot's markup is the same static
 * HTML on every page and in the app. An offer is good for one press, so the
 * control leaves with it, whatever the reader answered; the browser makes a
 * new one on a later page if it still wants to. Nothing here ever opens the
 * dialog on its own.
 */

import type { InstallOffer } from './installPrompt'

/** The attribute on the root element, and the one on the foot's control. */
export const INSTALL_STATE = 'data-install'
export const INSTALL_ACTION = 'data-install-action'

type Listen = (type: string, listener: (event: Event) => void) => void

/** The browser slices `holdOffer` uses; tests pass stand-ins. */
export type OfferPage = {
  addEventListener: Listen
  document: {
    documentElement: Pick<Element, 'setAttribute' | 'removeAttribute'>
    addEventListener: Listen
  }
}

/** The offer held for each page, so a second offer adds no second listener. */
const held = new WeakMap<OfferPage, { offer?: InstallOffer }>()

export function holdOffer(offer: InstallOffer, page: OfferPage = window): void {
  const root = page.document.documentElement
  let state = held.get(page)
  if (!state) {
    const fresh: { offer?: InstallOffer } = {}
    state = fresh
    held.set(page, fresh)
    const drop = () => {
      fresh.offer = undefined
      root.removeAttribute(INSTALL_STATE)
    }
    page.addEventListener('appinstalled', drop)
    page.document.addEventListener('click', (event) => {
      const target = event.target as Partial<Element> | null
      const spent = fresh.offer
      if (!spent || !target?.closest?.(`[${INSTALL_ACTION}]`)) return
      drop()
      void spent.prompt().catch(() => undefined)
    })
  }
  state.offer = offer
  root.setAttribute(INSTALL_STATE, '')
}
