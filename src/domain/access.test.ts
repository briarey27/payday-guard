import { describe, expect, it } from 'vitest'

import {
  canActivateFinancialEvent,
  FREE_ACTIVE_FINANCIAL_EVENT_LIMIT,
  getActiveFinancialEventCount,
  getProductCapabilities,
} from '@/domain/access'
import type { FinancialCheckpoint } from '@/domain/types'

function makeCheckpoint(
  id: string,
  status: FinancialCheckpoint['status'] = 'planned',
): FinancialCheckpoint {
  return {
    id,
    title: id,
    kind: 'custom',
    effect: 'outflow',
    amount: 10,
    date: '2026-08-01',
    recurrence: 'none',
    status,
    createdAt: '2026-07-26T12:00:00.000Z',
    updatedAt: '2026-07-26T12:00:00.000Z',
  }
}

describe('product access capabilities', () => {
  it('limits Free to five active financial events', () => {
    const checkpoints = Array.from(
      { length: FREE_ACTIVE_FINANCIAL_EVENT_LIMIT },
      (_, index) => makeCheckpoint(`event-${index}`),
    )

    expect(getActiveFinancialEventCount(checkpoints)).toBe(5)
    expect(canActivateFinancialEvent(checkpoints, 'free')).toBe(false)
  })

  it('does not count archived events toward the Free limit', () => {
    const checkpoints = [
      ...Array.from({ length: 4 }, (_, index) => makeCheckpoint(`event-${index}`)),
      makeCheckpoint('archived-event', 'archived'),
    ]

    expect(getActiveFinancialEventCount(checkpoints)).toBe(4)
    expect(canActivateFinancialEvent(checkpoints, 'free')).toBe(true)
  })

  it('allows editing an existing active event while Free is at the limit', () => {
    const checkpoints = Array.from(
      { length: FREE_ACTIVE_FINANCIAL_EVENT_LIMIT },
      (_, index) => makeCheckpoint(`event-${index}`),
    )

    expect(canActivateFinancialEvent(checkpoints, 'free', 'event-0')).toBe(true)
  })

  it('does not limit Full financial events', () => {
    const checkpoints = Array.from(
      { length: 20 },
      (_, index) => makeCheckpoint(`event-${index}`),
    )

    expect(canActivateFinancialEvent(checkpoints, 'full')).toBe(true)
    expect(getProductCapabilities('full')).toMatchObject({
      activeFinancialEventLimit: null,
      canConfigureAdvancedRules: true,
      canUseDetailedTracking: true,
    })
  })
})
