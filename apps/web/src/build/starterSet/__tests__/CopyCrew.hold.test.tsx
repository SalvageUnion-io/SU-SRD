import { afterAll, describe, expect, test } from 'bun:test'

/**
 * "Copy the crew" while the session settles: its room is held by a Button
 * nobody can see or reach, so the band's row is open before the control is,
 * and the page under it does not move when the control arrives.
 */

import { render } from '@testing-library/react'
import { installServerMocks } from '../../../components/__tests__/serverMock'

const serverMocks = await installServerMocks({ router: 'probed' })

const { SyncContext } = await import('../../../replica/syncContext')
const { CopyCrew } = await import('../CopyCrew')

afterAll(() => serverMocks.restore())

const confirm = async () => false

function renderAt(status: 'syncing' | 'offline') {
  return render(
    <SyncContext.Provider value={{ status, canWrite: false, outdated: false }}>
      <CopyCrew confirm={confirm} />
    </SyncContext.Provider>
  )
}

describe('Copy the crew, before the session settles', () => {
  test('holds a compact Button’s room: unseen, disabled, off the tab order and the tree', () => {
    const { container } = renderAt('syncing')
    const hold = container.querySelector('button')
    expect(hold).not.toBeNull()
    expect(hold?.className).toContain('su-btn--compact')
    expect(hold?.style.visibility).toBe('hidden')
    expect(hold?.disabled).toBe(true)
    expect(hold?.getAttribute('aria-hidden')).toBe('true')
    expect(hold?.tabIndex).toBe(-1)
  })

  test('offline it is absent, as every write is', () => {
    const { container } = renderAt('offline')
    expect(container.firstChild).toBeNull()
  })
})
