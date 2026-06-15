import { describe, expect, it } from 'vitest'

import type { FinancialCheckpoint } from '@/domain/types'
import { getPlanningTargetOptions } from '@/features/settings/lib/settings-screen-model'

function makeCheckpoint(overrides: Partial<FinancialCheckpoint>): FinancialCheckpoint {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    title: overrides.title ?? 'Checkpoint',
    kind: overrides.kind ?? 'custom',
    effect: overrides.effect ?? 'outflow',
    amount: overrides.amount ?? 0,
    date: overrides.date,
    dayOfMonth: overrides.dayOfMonth,
    recurrence: overrides.recurrence ?? 'none',
    status: overrides.status ?? 'planned',
    createdAt: overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
    updatedAt: overrides.updatedAt ?? overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
  }
}

describe('settings screen model', () => {
  it('offers only target reserves as planning target options', () => {
    const options = getPlanningTargetOptions([
      makeCheckpoint({ id: 'rent', kind: 'rent', effect: 'outflow' }),
      makeCheckpoint({ id: 'goal', kind: 'saving_goal', effect: 'target_reserve' }),
      makeCheckpoint({ id: 'archived-goal', kind: 'saving_goal', effect: 'target_reserve', status: 'archived' }),
    ])

    expect(options.map((checkpoint) => checkpoint.id)).toEqual(['goal'])
  })
})
