import type { CSSProperties } from 'react'
import { atomsCopy } from '../../messages/components-atoms'
import { Text } from '../atoms/Text'

/** Under its box, at its right edge, where the typing ends. */
const AT_END = { margin: 0, textAlign: 'right' } satisfies CSSProperties

/** How near the limit the count shows: the last tenth, and never fewer than the last 10. */
function nearLimit(length: number, max: number): boolean {
  return max - length <= Math.max(10, Math.round(max / 10))
}

/**
 * A text box's characters left (K18, quiet by default): nothing while there is
 * plenty of room, the count once the typing nears `max`. Its polite status is
 * always mounted, out of the row when empty, so the count is heard as it
 * appears.
 */
export function CharactersLeft({ length, max }: { length: number; max: number }) {
  const left = Math.max(0, max - length)
  if (!nearLimit(length, max)) return <p role="status" className="su-sr-only" />
  return (
    <Text as="p" variant="note" role="status" style={AT_END}>
      {left === 1 ? atomsCopy('oneCharacterLeft') : atomsCopy('charactersLeft', { count: left })}
    </Text>
  )
}
