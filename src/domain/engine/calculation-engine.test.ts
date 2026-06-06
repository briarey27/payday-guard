import { describe, expect, it } from 'vitest'

import { DEFAULT_SETTINGS } from '@/domain/constants'
import {
  applyDailyCheckIn,
  buildCheckpointOccurrences,
  calculateFinancialSnapshot,
  calculateSafeDailyLimit,
  getActivePlanningWindow,
  getCurrentBalanceEstimate,
  simulatePurchase,
} from '@/domain/engine/calculation-engine'
import type {
  BalanceCorrection,
  DailyCheckIn,
  FinancialCheckpoint,
  OptionalExpense,
  Settings,
} from '@/domain/types'

const TEST_SETTINGS: Settings = {
  ...DEFAULT_SETTINGS,
  lowDailyThreshold: 10,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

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
    priority: overrides.priority ?? 'normal',
    status: overrides.status ?? 'planned',
    createdAt: overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
    updatedAt: overrides.updatedAt ?? overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
  }
}

function makeCorrection(overrides: Partial<BalanceCorrection>): BalanceCorrection {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    amount: overrides.amount ?? 0,
    dateTime: overrides.dateTime ?? '2026-01-01T09:00:00.000Z',
    reason: overrides.reason ?? 'manual_correction',
    note: overrides.note,
    createdAt: overrides.createdAt ?? overrides.dateTime ?? '2026-01-01T09:00:00.000Z',
  }
}

function makeCheckIn(overrides: Partial<DailyCheckIn>): DailyCheckIn {
  const status = overrides.status ?? 'within_limit'
  const dailyLimitSnapshot = overrides.dailyLimitSnapshot ?? 0
  const deltaAmount = overrides.deltaAmount
  const estimatedSpendAmount =
    overrides.estimatedSpendAmount ??
    (status === 'under_limit'
      ? Math.max(0, dailyLimitSnapshot - (deltaAmount ?? 0))
      : status === 'over_limit'
        ? dailyLimitSnapshot + (deltaAmount ?? 0)
        : dailyLimitSnapshot)

  return {
    id: overrides.id ?? crypto.randomUUID(),
    date: overrides.date ?? '2026-01-01',
    recordedAt: overrides.recordedAt ?? `${overrides.date ?? '2026-01-01'}T21:00:00.000Z`,
    status,
    dailyLimitSnapshot,
    deltaAmount,
    estimatedSpendAmount,
    note: overrides.note,
    createdAt: overrides.createdAt ?? overrides.recordedAt ?? '2026-01-01T21:00:00.000Z',
    updatedAt: overrides.updatedAt ?? overrides.recordedAt ?? '2026-01-01T21:00:00.000Z',
  }
}

function makeExpense(overrides: Partial<OptionalExpense>): OptionalExpense {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    amount: overrides.amount ?? 0,
    dateTime: overrides.dateTime ?? '2026-01-01T12:00:00.000Z',
    categoryId: overrides.categoryId,
    necessity: overrides.necessity ?? 'optional',
    note: overrides.note,
    createdAt: overrides.createdAt ?? overrides.dateTime ?? '2026-01-01T12:00:00.000Z',
    updatedAt: overrides.updatedAt ?? overrides.dateTime ?? '2026-01-01T12:00:00.000Z',
  }
}

function makeInput(overrides: Partial<Parameters<typeof calculateFinancialSnapshot>[0]>) {
  return {
    today: overrides.today ?? '2026-01-01',
    checkpoints: overrides.checkpoints ?? [],
    balanceCorrections: overrides.balanceCorrections ?? [makeCorrection({ amount: 1000 })],
    dailyCheckIns: overrides.dailyCheckIns ?? [],
    optionalExpenses: overrides.optionalExpenses ?? [],
    settings: overrides.settings ?? TEST_SETTINGS,
  }
}

describe('check-in-first calculation engine', () => {
  it('returns setup incomplete when no balance correction exists', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({ balanceCorrections: [] }))

    expect(snapshot.setupIncomplete).toBe(true)
    expect(snapshot.balanceConfidence).toBe('unknown')
    expect(snapshot.riskLevel).toBe('danger')
  })

  it('calculates the base payday survival scenario', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-02-01',
      balanceCorrections: [makeCorrection({ amount: 3000, dateTime: '2026-02-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ title: 'Payday', kind: 'income', effect: 'inflow', amount: 3000, date: '2026-02-15' }),
        makeCheckpoint({ title: 'Rent', kind: 'rent', effect: 'outflow', amount: 1000, date: '2026-02-05', priority: 'critical' }),
        makeCheckpoint({ title: 'Debt', kind: 'debt_payment', effect: 'outflow', amount: 1000, date: '2026-02-12', priority: 'high' }),
      ],
    }))

    expect(snapshot.planningWindow.mode).toBe('survival')
    expect(snapshot.planningWindow.endDate).toBe('2026-02-15')
    expect(snapshot.dailySafeLimit).toBe(71.42)
    expect(snapshot.riskLevel).toBe('safe')
  })

  it('uses daily check-ins as estimated spending after the latest balance correction', () => {
    const estimate = getCurrentBalanceEstimate(makeInput({
      today: '2026-05-03',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-01T09:00:00.000Z' })],
      dailyCheckIns: [
        makeCheckIn({ date: '2026-05-01', dailyLimitSnapshot: 40, recordedAt: '2026-05-01T21:00:00.000Z' }),
        makeCheckIn({ date: '2026-05-02', status: 'over_limit', dailyLimitSnapshot: 40, deltaAmount: 10, recordedAt: '2026-05-02T21:00:00.000Z' }),
      ],
    }))

    expect(estimate.amount).toBe(910)
    expect(estimate.confidence).toBe('fresh')
  })

  it('orders same-day balance corrections and check-ins by timestamp', () => {
    const beforeCorrection = getCurrentBalanceEstimate(makeInput({
      today: '2026-05-03',
      balanceCorrections: [makeCorrection({ amount: 870, dateTime: '2026-05-03T10:00:00.000Z' })],
      dailyCheckIns: [
        makeCheckIn({ date: '2026-05-03', dailyLimitSnapshot: 40, recordedAt: '2026-05-03T09:00:00.000Z' }),
      ],
    }))
    const afterCorrection = getCurrentBalanceEstimate(makeInput({
      today: '2026-05-03',
      balanceCorrections: [makeCorrection({ amount: 870, dateTime: '2026-05-03T10:00:00.000Z' })],
      dailyCheckIns: [
        makeCheckIn({ date: '2026-05-03', dailyLimitSnapshot: 40, recordedAt: '2026-05-03T21:00:00.000Z' }),
      ],
    }))

    expect(beforeCorrection.amount).toBe(870)
    expect(afterCorrection.amount).toBe(830)
  })

  it('lets exact expenses win over same-day check-in estimates', () => {
    const estimate = getCurrentBalanceEstimate(makeInput({
      today: '2026-05-03',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-01T09:00:00.000Z' })],
      dailyCheckIns: [
        makeCheckIn({ date: '2026-05-02', dailyLimitSnapshot: 50, recordedAt: '2026-05-02T21:00:00.000Z' }),
      ],
      optionalExpenses: [makeExpense({ amount: 20, dateTime: '2026-05-02T14:00:00.000Z' })],
    }))

    expect(estimate.amount).toBe(980)
  })

  it('protects only the explicitly selected active target reserve', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-01',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-01T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, activePlanningTargetId: 'goal-a' },
      checkpoints: [
        makeCheckpoint({ id: 'goal-a', title: 'Trip', kind: 'saving_goal', effect: 'target_reserve', amount: 500, date: '2026-05-10' }),
        makeCheckpoint({ id: 'goal-b', title: 'Other reserve', kind: 'saving_goal', effect: 'target_reserve', amount: 700, date: '2026-05-08' }),
      ],
    }))

    expect(snapshot.planningWindow.mode).toBe('goal')
    expect(snapshot.activeTargetReserve?.checkpointId).toBe('goal-a')
    expect(snapshot.dailySafeLimit).toBe(55.55)
  })

  it('keeps an unresolved active target reserve protected after its date', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-12',
      balanceCorrections: [makeCorrection({ amount: 600, dateTime: '2026-05-12T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, activePlanningTargetId: 'goal-a' },
      checkpoints: [
        makeCheckpoint({ id: 'goal-a', title: 'Reserve', kind: 'saving_goal', effect: 'target_reserve', amount: 500, date: '2026-05-10' }),
      ],
    }))

    expect(snapshot.planningWindow.endDate).toBe('2026-05-12')
    expect(snapshot.dailySafeLimit).toBe(100)
  })

  it('keeps overdue planned outflows protected and marks danger', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-03',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-03T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ id: 'late-rent', title: 'Late rent', kind: 'rent', effect: 'outflow', amount: 200, date: '2026-05-01', priority: 'critical' }),
      ],
    }))

    expect(snapshot.overduePlannedOutflows).toHaveLength(1)
    expect(snapshot.protectedAmount).toBe(200)
    expect(snapshot.riskLevel).toBe('danger')
  })

  it('supports monthly checkpoints and moves invalid month days to the last day', () => {
    const occurrences = buildCheckpointOccurrences(makeInput({
      today: '2026-02-20',
      checkpoints: [
        makeCheckpoint({
          id: 'month-end',
          title: 'Month end bill',
          effect: 'outflow',
          amount: 31,
          recurrence: 'monthly',
          dayOfMonth: 31,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
      ],
    }))

    expect(occurrences.some((occurrence) => occurrence.date === '2026-02-28')).toBe(true)
  })

  it('keeps risk level separate from stale balance confidence', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-10',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-01T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, missedCheckInGraceDays: 2 },
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 1000, date: '2026-05-20' }),
      ],
    }))

    expect(snapshot.balanceConfidence).toBe('stale')
    expect(snapshot.riskLevel).toBe('safe')
  })

  it('creates check-in estimates from status and delta', () => {
    const under = applyDailyCheckIn({
      date: '2026-05-01',
      status: 'under_limit',
      dailyLimitSnapshot: 40,
      deltaAmount: 15,
      recordedAt: '2026-05-01T21:00:00.000Z',
    })
    const over = applyDailyCheckIn({
      date: '2026-05-01',
      status: 'over_limit',
      dailyLimitSnapshot: 40,
      deltaAmount: 20,
      recordedAt: '2026-05-01T21:00:00.000Z',
    })

    expect(under.estimatedSpendAmount).toBe(25)
    expect(over.estimatedSpendAmount).toBe(60)
  })

  it('simulates technically affordable and practically dangerous purchases', () => {
    const input = makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-06-01T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, lowDailyThreshold: 10, reserveBuffer: 0 },
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 1000, date: '2026-06-15' }),
        makeCheckpoint({ kind: 'rent', effect: 'outflow', amount: 800, date: '2026-06-10', priority: 'critical' }),
      ],
    })

    const result = simulatePurchase(input, { amount: 70 })

    expect(result.isTechnicallyAffordable).toBe(true)
    expect(result.isPracticallyDangerous).toBe(true)
    expect(result.dailyLimitAfterPurchase).toBeLessThan(TEST_SETTINGS.lowDailyThreshold)
  })

  it('marks purchase practically dangerous when projected surplus is at the reserve buffer', () => {
    const result = simulatePurchase(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 500, dateTime: '2026-06-01T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, lowDailyThreshold: 0, reserveBuffer: 100 },
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 1000, date: '2026-06-11' }),
      ],
    }), { amount: 1 })

    expect(result.isTechnicallyAffordable).toBe(true)
    expect(result.minProjectedSurplusAfterPurchase).toBeLessThanOrEqual(100)
    expect(result.isPracticallyDangerous).toBe(true)
  })

  it('does not subtract a future purchase from current balance today', () => {
    const result = simulatePurchase(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-06-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 1000, date: '2026-06-15' }),
      ],
    }), { amount: 200, date: '2026-06-05' })

    expect(result.snapshot.currentBalance).toBe(1000)
    expect(result.date).toBe('2026-06-05')
  })

  it('applies same-day income before protected outflow and purchase in simulation', () => {
    const result = simulatePurchase(makeInput({
      today: '2026-08-01',
      balanceCorrections: [makeCorrection({ amount: 100, dateTime: '2026-08-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 500, date: '2026-08-01' }),
        makeCheckpoint({ kind: 'rent', effect: 'outflow', amount: 300, date: '2026-08-01', priority: 'critical' }),
      ],
    }), { amount: 250 })

    expect(result.isTechnicallyAffordable).toBe(true)
    expect(result.firstNegativeDate).toBeUndefined()
  })

  it('models 1st and 15th salary as two monthly checkpoints', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-02',
      balanceCorrections: [makeCorrection({ amount: 900, dateTime: '2026-05-02T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({
          id: 'salary-1',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 1,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'salary-15',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 15,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.planningWindow.nextInflowDate).toBe('2026-05-15')
  })

  it('marks purchase not affordable when active-window projection fails', () => {
    const result = simulatePurchase(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 500, dateTime: '2026-06-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 1000, date: '2026-06-15' }),
        makeCheckpoint({ kind: 'rent', effect: 'outflow', amount: 400, date: '2026-06-10', priority: 'critical' }),
      ],
    }), { amount: 200 })

    expect(result.isTechnicallyAffordable).toBe(false)
    expect(result.firstNegativeDate ?? result.affectedCheckpointId).toBeTruthy()
  })

  it('uses active planning target id when selecting the planning window', () => {
    const window = getActivePlanningWindow(makeInput({
      today: '2026-05-01',
      settings: { ...TEST_SETTINGS, activePlanningTargetId: 'goal' },
      checkpoints: [
        makeCheckpoint({ id: 'goal', effect: 'target_reserve', kind: 'saving_goal', amount: 300, date: '2026-05-12' }),
        makeCheckpoint({ effect: 'inflow', kind: 'income', amount: 2000, date: '2026-05-20' }),
      ],
    }))

    expect(window.mode).toBe('goal')
    expect(window.endDate).toBe('2026-05-12')
  })

  it('uses important non-reserve checkpoints as explicit planning targets', () => {
    const window = getActivePlanningWindow(makeInput({
      today: '2026-05-01',
      settings: { ...TEST_SETTINGS, activePlanningTargetId: 'rent' },
      checkpoints: [
        makeCheckpoint({ id: 'rent', effect: 'outflow', kind: 'rent', amount: 700, date: '2026-05-05', priority: 'critical' }),
        makeCheckpoint({ effect: 'inflow', kind: 'income', amount: 2000, date: '2026-05-20' }),
      ],
    }))

    expect(window.mode).toBe('goal')
    expect(window.endDate).toBe('2026-05-05')
  })

  it('returns rounded safe daily limit using floor mode', () => {
    const result = calculateSafeDailyLimit(makeInput({
      today: '2026-07-01',
      balanceCorrections: [makeCorrection({ amount: 100, dateTime: '2026-07-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 100, date: '2026-07-04' }),
      ],
    }))

    expect(result.amount).toBe(33.33)
  })
})
