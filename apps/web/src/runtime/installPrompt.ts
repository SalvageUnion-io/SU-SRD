/**
 * installPrompt — when the page foot's one "Install app" control draws
 * (`components/compositions/Footer.tsx`).
 *
 * The site never asks: no banner, no dialog on arrival. The browser's own
 * offer (`beforeinstallprompt`: Chrome, Edge and the other Chromium browsers)
 * is held, which also keeps Android's own banner shut, and the foot's control
 * spends it when the reader presses it (`./installOffer.ts`, a chunk only a
 * browser that makes the offer ever fetches). An installed app gets no offer.
 *
 * iOS has no such event, only the Share menu's "Add to Home Screen". There the
 * foot draws a line of instruction behind the same words instead, with no
 * script at all (`footer.css`). Firefox and desktop Safari install from their
 * own menus and offer the page nothing: the control never draws.
 */

/** The browser's install offer: an event whose `prompt()` opens its dialog, once. */
export type InstallOffer = Event & { prompt: () => Promise<unknown> }

type OfferHost = { addEventListener: (type: string, listener: (event: Event) => void) => void }

export function watchInstall(
  host: OfferHost = window,
  load: () => Promise<{ holdOffer: (offer: InstallOffer) => void }> = () => import('./installOffer')
): void {
  host.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    void load()
      .then((m) => m.holdOffer(event as InstallOffer))
      .catch(() => undefined)
  })
}
