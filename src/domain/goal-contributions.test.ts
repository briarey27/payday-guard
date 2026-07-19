import { describe, expect, it } from 'vitest'

import {
  getGoalContributionProgress,
  getGoalContributionRequirement,
} from '@/domain/goal-contributions'
import type { CheckpointOccurrenceResolution, FinancialCheckpoint } from '@/domain/types'

const goal: FinancialCheckpoint = {
  id: 'goal',
  title: 'Emergency fund',
  kind: 'saving_goal',
  effect: 'target_reserve',
  amount: 600,
  date: '2026-12-20',
  recurrence: 'none',
  status: 'planned',
  goal: { initialSavedAmount: 100 },
  createdAt: '2026-07-01T08:00:00.000Z',
  updatedAt: '2026-07-01T08:00:00.000Z',
}

function contribution(input: Partial<CheckpointOccurrenceResolution> = {}): CheckpointOccurrenceResolution {
  return {
    id: 'goal:goal:2026-07-01',
    checkpointId: 'goal',
    occurrenceDate: '2026-07-01',
    status: 'completed',
    resolutionKind: 'goal_contribution',
    amount: 100,
    plannedDate: '2026-07-15',
    resolvedAt: '2026-07-15T12:00:00.000Z',
    ...input,
  }
}

describe('goal contributions', () => {
  it('combines the initial amount with fixed completed contributions', () => {
    expect(getGoalContributionProgress(goal, [contribution()])).toEqual({
      initialSavedAmount: 100,
      contributedAmount: 100,
      savedAmount: 200,
      remainingAmount: 400,
      progressPercent: 33.3,
    })
  })

  it('spreads the remaining amount over the current and remaining target months', () => {
    expect(getGoalContributionRequirement(goal, [], '2026-07-10')).toMatchObject({
      period: '2026-07-01',
      periodCount: 6,
      amount: 83.34,
      status: 'planned',
    })
  })

  it('moves a skipped current contribution into future months', () => {
    const skipped = contribution({ status: 'skipped', amount: 83.34 })
    const current = getGoalContributionRequirement(goal, [skipped], '2026-07-20')
    const next = getGoalContributionRequirement(goal, [skipped], '2026-08-01')

    expect(current).toMatchObject({ status: 'skipped', periodCount: 5, amount: 83.34 })
    expect(next).toMatchObject({ status: 'planned', periodCount: 5, amount: 100 })
  })
})
