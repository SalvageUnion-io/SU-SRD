/**
 * SheetActionsMenu — the sticky-bar "⋯" overflow.
 *
 * At small widths the condensed sheet bar is too crowded for every sheet
 * action, so Sheet.tsx folds the reads and admin moves (Print, Export, the
 * container move, the Change Log) into this anchored panel — the UI library's
 * `PopoverPanel`: non-modal, closed by Escape (focus back on the trigger), a
 * press outside it, the trigger, or a dialog opening. Its items only mount
 * while open, so whatever an item opens (the Change Log, a confirm) keeps its state on the
 * always-mounted Sheet.
 */

import { Ellipsis } from 'lucide-react'
import type { ReactNode } from 'react'
import { PopoverPanel } from '../../components/app'
import { Button, tokens } from '../../components/index'
import { buildSheetCopy } from '../../messages/build-sheet'

type SheetActionsMenuProps = {
  /** The actions — buttons and controls, not menu items. */
  children: ReactNode
}

export function SheetActionsMenu({ children }: SheetActionsMenuProps) {
  return (
    // A disclosure, not a role=menu widget: the panel holds arbitrary controls,
    // and menu semantics would promise menuitem roles and arrow-key navigation
    // they do not have.
    <PopoverPanel
      label={buildSheetCopy('sheetActions')}
      trigger={
        // The icon rung at the page-top control height (`.su-page-action`),
        // which the library squares to it: a Compact line, so a Compact glyph.
        <Button
          size="iconOnly"
          aria-label={buildSheetCopy('moreActions')}
          className="su-page-action"
        >
          <Ellipsis size={tokens.iconSize.compact} aria-hidden="true" />
        </Button>
      }
    >
      {children}
    </PopoverPanel>
  )
}
