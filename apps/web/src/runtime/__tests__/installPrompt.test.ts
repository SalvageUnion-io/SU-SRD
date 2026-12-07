/**
 * The foot's "Install app" (`../installPrompt.ts`, `../installOffer.ts`):
 * drawn only while the browser has an install to offer, spent in one press,
 * and never opened by the page itself.
 */

import { describe, expect, test } from 'bun:test'
import type { OfferPage } from '../installOffer'
import { holdOffer, INSTALL_ACTION, INSTALL_STATE } from '../installOffer'
import type { InstallOffer } from '../installPrompt'
import { watchInstall } from '../installPrompt'

function fakePage() {
  const attrs = new Map<string, string>()
  const windowListeners = new Map<string, ((event: Event) => void)[]>()
  const documentListeners = new Map<string, ((event: Event) => void)[]>()
  const listen =
    (map: Map<string, ((event: Event) => void)[]>) =>
    (type: string, listener: (event: Event) => void) =>
      void map.set(type, [...(map.get(type) ?? []), listener])
  const page: OfferPage = {
    addEventListener: listen(windowListeners),
    document: {
      documentElement: {
        setAttribute: (name, value) => void attrs.set(name, value),
        removeAttribute: (name) => void attrs.delete(name),
      },
      addEventListener: listen(documentListeners),
    },
  }
  let prompts = 0
  let prevented = 0
  const offer = () =>
    ({
      preventDefault: () => void prevented++,
      prompt: () => {
        prompts++
        return Promise.resolve({ outcome: 'dismissed' })
      },
    }) as unknown as InstallOffer
  return {
    page,
    offer,
    drawn: () => attrs.has(INSTALL_STATE),
    prompts: () => prompts,
    prevented: () => prevented,
    listeners: () =>
      [...windowListeners.values(), ...documentListeners.values()].reduce(
        (sum, list) => sum + list.length,
        0
      ),
    emit: (type: string, event: Event = {} as Event) => {
      for (const listener of windowListeners.get(type) ?? []) listener(event)
    },
    /** A click on the control, or on something else. */
    press(onControl = true) {
      const target = {
        closest: (selector: string) =>
          onControl && selector === `[${INSTALL_ACTION}]` ? {} : null,
      }
      for (const listener of documentListeners.get('click') ?? [])
        listener({ target } as unknown as Event)
    },
  }
}

describe('watching for the offer', () => {
  test('nothing loads, and nothing is asked, until the browser offers', () => {
    const fake = fakePage()
    let loads = 0
    watchInstall(fake.page, () => {
      loads++
      return Promise.resolve({ holdOffer })
    })
    expect(loads).toBe(0)
    expect(fake.drawn()).toBe(false)
  })

  test("the offer is held, not shown: the browser's own banner stays shut", async () => {
    const fake = fakePage()
    const loaded = Promise.resolve({
      holdOffer: (offer: InstallOffer) => holdOffer(offer, fake.page),
    })
    watchInstall(fake.page, () => loaded)
    fake.emit('beforeinstallprompt', fake.offer())
    await loaded
    await Promise.resolve()
    expect(fake.prevented()).toBe(1)
    expect(fake.prompts()).toBe(0)
    expect(fake.drawn()).toBe(true)
  })

  test('a chunk that will not load leaves the page as it was', async () => {
    const fake = fakePage()
    watchInstall(fake.page, () => Promise.reject(new Error('offline')))
    fake.emit('beforeinstallprompt', fake.offer())
    for (let tick = 0; tick < 5; tick++) await Promise.resolve()
    expect(fake.drawn()).toBe(false)
  })
})

describe('a held offer', () => {
  test('a press spends it once, and the control leaves with it', () => {
    const fake = fakePage()
    holdOffer(fake.offer(), fake.page)
    fake.press(false)
    expect(fake.prompts()).toBe(0)
    expect(fake.drawn()).toBe(true)
    fake.press()
    fake.press()
    expect(fake.prompts()).toBe(1)
    expect(fake.drawn()).toBe(false)
  })

  test('installing takes the control away', () => {
    const fake = fakePage()
    holdOffer(fake.offer(), fake.page)
    fake.emit('appinstalled')
    expect(fake.drawn()).toBe(false)
    fake.press()
    expect(fake.prompts()).toBe(0)
  })

  test('a later offer draws the control again, on the same listeners', () => {
    const fake = fakePage()
    holdOffer(fake.offer(), fake.page)
    const listening = fake.listeners()
    fake.press()
    holdOffer(fake.offer(), fake.page)
    expect(fake.listeners()).toBe(listening)
    expect(fake.drawn()).toBe(true)
    fake.press()
    expect(fake.prompts()).toBe(2)
  })
})
