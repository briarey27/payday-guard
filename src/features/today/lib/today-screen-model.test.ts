import { describe, expect, it } from 'vitest'

import type { DailyForecastItem } from '@/domain/engine/calculation-engine'
import type { FinancialCheckpoint } from '@/domain/types'
import {
  getFinancialProtectionSummary,
  getNextRecurringIncomeDate,
  getPlanIssueSummary,
  getUpcomingPlannedCheckpoints,
} from '@/features/today/lib/today-screen-model'

function makeCheckpoint(
  id: string,
  title: string,
  effect: FinancialCheckpoint['effect'],
  recurrence: FinancialCheckpoint['recurrence'],
  timing: Pick<FinancialCheckpoint, 'date' | 'dayOfMonth'>,
): FinancialCheckpoint {
  return {
    id,
    title,
    kind: effect === 'inflow' ? 'income' : effect === 'outflow' ? 'mandatory_payment' : 'saving_goal',
    effect,
    amount: 100,
    recurrence,
    status: 'planned',
    createdAt: '2026-07-01T00:00:00.000Z',
    updatedAt: '2026-07-01T00:00:00.000Z',
    ...timing,
  }
}

function makeForecastDay(overrides: Partial<DailyForecastItem>): DailyForecastItem {
  return {
    date: '2026-07-26',
    startingBalance: 100,
    inflowsTotal: 0,
    outflowsTotal: 500,
    optionalExpensesTotal: 0,
    targetReserveRequired: 0,
    overdueProtectedTotal: 0,
    discretionarySpend: 0,
    endingBalance: -400,
    availableSurplus: -400,
    projectedSurplus: -400,
    checkpointIds: ['rent'],
    isRisky: true,
    ...overrides,
  }
}

function makeSnapshot(minProjectedSurplus: number, outflowTotal: number) {
  return {
    minProjectedSurplus,
    recurringMonthly: {
      incomeTotal: 60,
      outflowTotal,
      targetReserveTotal: 0,
      net: 60 - outflowTotal,
      shortfall: 0,
    },
  }
}

describe('getFinancialProtectionSummary', () => {
  it('describes a meaningful cushion in months of recurring mandatory payments', () => {
    expect(getFinancialProtectionSummary(makeSnapshot(1000, 30))).toEqual({
      amount: 1000,
      runwayMonths: 33.3,
    })
  })

  it('omits a cushion that covers less than one full month', () => {
    expect(getFinancialProtectionSummary(makeSnapshot(29.99, 30))).toBeNull()
  })

  it('omits the duration when recurring mandatory payments are unknown', () => {
    expect(getFinancialProtectionSummary(makeSnapshot(1000, 0))).toBeNull()
  })
})

describe('getUpcomingPlannedCheckpoints', () => {
  const rent = makeCheckpoint('rent', 'Rent', 'outflow', 'monthly', { dayOfMonth: 26 })
  const salary = makeCheckpoint('salary', 'Salary', 'inflow', 'monthly', { dayOfMonth: 2 })
  const target = makeCheckpoint('target', 'Reserve goal', 'target_reserve', 'none', { date: '2026-08-18' })

  it('orders events by their actual next occurrence instead of stored day or creation order', () => {
    expect(getUpcomingPlannedCheckpoints(
      [target, salary, rent],
      [],
      '2026-07-19',
    ).map((checkpoint) => checkpoint.id)).toEqual(['rent', 'salary', 'target'])
  })

  it('moves a resolved monthly occurrence to the following month', () => {
    expect(getUpcomingPlannedCheckpoints(
      [rent, salary, target],
      [{
        id: 'rent:2026-07-26',
        checkpointId: 'rent',
        occurrenceDate: '2026-07-26',
        status: 'completed',
        resolvedAt: '2026-07-19T10:00:00.000Z',
      }],
      '2026-07-19',
    ).map((checkpoint) => checkpoint.id)).toEqual(['salary', 'target', 'rent'])
  })
})

describe('getNextRecurringIncomeDate', () => {
  const salary = makeCheckpoint('salary', 'Salary', 'inflow', 'monthly', { dayOfMonth: 20 })
  const bonus = makeCheckpoint('bonus', 'Bonus', 'inflow', 'none', { date: '2026-07-15' })
  const rent = makeCheckpoint('rent', 'Rent', 'outflow', 'monthly', { dayOfMonth: 10 })

  it('uses the next unresolved recurring inflow and ignores one-time income', () => {
    expect(getNextRecurringIncomeDate(
      [bonus, rent, salary],
      [],
      '2026-07-12',
    )).toBe('2026-07-20')
  })

  it('moves the default to the following month after the current occurrence is resolved', () => {
    expect(getNextRecurringIncomeDate(
      [salary],
      [{
        id: 'salary:2026-07-20',
        checkpointId: 'salary',
        occurrenceDate: '2026-07-20',
        status: 'completed',
        resolvedAt: '2026-07-12T10:00:00.000Z',
      }],
      '2026-07-12',
    )).toBe('2026-08-20')
  })
})

describe('getPlanIssueSummary', () => {
  it('describes the first concrete shortfall and the payment that causes it', () => {
    const rent = makeCheckpoint('rent', 'Rent', 'outflow', 'monthly', { dayOfMonth: 26 })

    expect(getPlanIssueSummary({
      activeTargetReserve: null,
      firstRiskyDate: '2026-07-26',
      forecast: [makeForecastDay({})],
      riskLevel: 'danger',
    }, [rent])).toEqual({
      amount: 400,
      date: '2026-07-26',
      title: 'Rent',
    })
  })

  it('omits a shortfall for a safe plan', () => {
    expect(getPlanIssueSummary({
      activeTargetReserve: null,
      firstRiskyDate: null,
      forecast: [],
      riskLevel: 'safe',
    }, [])).toBeNull()
  })
})
