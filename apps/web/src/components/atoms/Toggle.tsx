import type { ComponentPropsWithRef, ReactNode } from 'react'
import { Button } from './Button'

/**
 * Toggle — one on/off (chrome K10): a `Button` (so the kit's `st-button`) at its line's
 * Size that stays pressed, `aria-pressed` carrying the state, pressed the ink
 * plate (a state, never rust: ruleset §3.1). An NPC's Actions, a reactor's
 * Shut down.
 *
 * `variant="pencil"` is the one on/off on an editable sheet line (dashed means
 * editable, ruleset §3.9): a crew lead's Details. Its words never change, so a
 * line's shape stays put; pressed, the pencil plate inverts to ink
 * (`.su-btn--pencil[aria-pressed]`).
 *
 * `variant="quiet"` is a frameless on/off whose leading `glyph` carries the
 * state (a pilot's Mark used: the used pip, hollow or filled, then "Used").
 * The glyph is already a box, so a plate around it would be a box in a box.
 *
 * One control, one job. A row of options that sets a value (one of them, or a
 * set of them: a filter, a deck's effects) is a `Segmented`; a row that
 * switches what a region shows is `Tabs`. A Toggle stands alone.
 */
export function Toggle({
  pressed,
  size = 'compact',
  variant,
  glyph,
  className,
  children,
  ...rest
}: Omit<ComponentPropsWithRef<'button'>, 'type' | 'aria-pressed'> & {
  pressed: boolean
  /** The Size (`styles/sizing.ts`) of the line it sits on. */
  size?: 'mini' | 'compact' | 'full'
  /** `pencil` on an editable sheet line; `quiet` when the glyph carries the state; the default plate elsewhere. */
  variant?: 'pencil' | 'quiet'
  /** A leading decorative glyph (the used pip), `aria-hidden` before the words: the state, with `quiet`. */
  glyph?: ReactNode
  children: ReactNode
}) {
  const look = variant ?? (pressed ? 'ink' : 'default')
  // The kit's button (`st-button` native, through `Button`) around SU's own:
  // a native toggle says `aria-pressed` itself.
  return (
    <Button
      type="button"
      aria-pressed={pressed}
      variant={look}
      size={size}
      glyph={glyph}
      className={className}
      {...rest}
    >
      {children}
    </Button>
  )
}
