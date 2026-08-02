import { describe, expect, it } from 'vitest'

import { DEFAULT_SETTINGS } from '@/domain/constants'
import {
  applyDailyCheckIn,
  buildCheckpointOccurrences,
  buildDailyForecast,
  calculateFinancialSnapshot,
  calculateSafeDailyLimit,
  getActivePlanningWindow,
  getCurrentBalanceEstimate,
  simulatePurchase,
} from '@/domain/engine/calculation-engine'
import type {
  BalanceCorrection,
  CashMovement,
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
    status: overrides.status ?? 'planned',
    goal: overrides.goal,
    resolvedAt: overrides.resolvedAt,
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
    date: overrides.date,
    dateTime: overrides.dateTime ?? '2026-01-01T12:00:00.000Z',
    categoryId: overrides.categoryId,
    necessity: overrides.necessity ?? 'optional',
    dailyLimitSnapshot: overrides.dailyLimitSnapshot,
    note: overrides.note,
    createdAt: overrides.createdAt ?? overrides.dateTime ?? '2026-01-01T12:00:00.000Z',
    updatedAt: overrides.updatedAt ?? overrides.dateTime ?? '2026-01-01T12:00:00.000Z',
  }
}

function makeCashMovement(overrides: Partial<CashMovement>): CashMovement {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    direction: overrides.direction ?? 'outflow',
    amount: overrides.amount ?? 0,
    dateTime: overrides.dateTime ?? '2026-01-01T12:00:00.000Z',
    note: overrides.note,
    fundingSource: overrides.fundingSource,
    borrowingRepaymentCheckpointId: overrides.borrowingRepaymentCheckpointId,
    createdAt: overrides.createdAt ?? overrides.dateTime ?? '2026-01-01T12:00:00.000Z',
  }
}

function makeInput(overrides: Partial<Parameters<typeof calculateFinancialSnapshot>[0]>) {
  return {
    today: overrides.today ?? '2026-01-01',
    checkpoints: overrides.checkpoints ?? [],
    checkpointOccurrenceResolutions: overrides.checkpointOccurrenceResolutions ?? [],
    balanceCorrections: overrides.balanceCorrections ?? [makeCorrection({ amount: 1000 })],
    dailyCheckIns: overrides.dailyCheckIns ?? [],
    cashMovements: overrides.cashMovements ?? [],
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
        makeCheckpoint({ title: 'Rent', kind: 'rent', effect: 'outflow', amount: 1000, date: '2026-02-05' }),
        makeCheckpoint({ title: 'Debt', kind: 'debt_payment', effect: 'outflow', amount: 1000, date: '2026-02-12' }),
      ],
    }))

    expect(snapshot.planningWindow.mode).toBe('survival')
    expect(snapshot.planningWindow.endDate).toBe('2026-02-15')
    expect(snapshot.dailySafeLimit).toBe(71.42)
    expect(snapshot.riskLevel).toBe('safe')
  })

  it('protects monthly rent due before payday even when payday is the planning boundary', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-07-12',
      balanceCorrections: [makeCorrection({ amount: 10_000, dateTime: '2026-07-12T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({
          id: 'rent',
          title: 'Rent',
          kind: 'rent',
          effect: 'outflow',
          amount: 95_000,
          dayOfMonth: 15,
          recurrence: 'monthly',
          createdAt: '2026-06-01T09:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'salary',
          title: 'Salary',
          kind: 'income',
          effect: 'inflow',
          amount: 120_000,
          dayOfMonth: 20,
          recurrence: 'monthly',
          createdAt: '2026-06-01T09:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.currentBalance).toBe(10_000)
    expect(snapshot.dailySafeLimit).toBe(0)
    expect(snapshot.riskLevel).toBe('danger')
    expect(snapshot.firstNegativeDate).toBe('2026-07-15')
    expect(snapshot.recurringMonthly.outflowTotal).toBe(95_000)
  })

  it('resolves one monthly occurrence without disabling the recurring template', () => {
    const input = makeInput({
      today: '2026-07-12',
      checkpointOccurrenceResolutions: [{
        id: 'rent:2026-07-15',
        checkpointId: 'rent',
        occurrenceDate: '2026-07-15',
        status: 'completed',
        resolvedAt: '2026-07-12T10:00:00.000Z',
      }],
      checkpoints: [
        makeCheckpoint({
          id: 'rent',
          kind: 'rent',
          effect: 'outflow',
          amount: 95_000,
          dayOfMonth: 15,
          recurrence: 'monthly',
          createdAt: '2026-06-01T09:00:00.000Z',
        }),
      ],
    })
    const occurrences = buildCheckpointOccurrences(input, 40)

    expect(occurrences.find((occurrence) => occurrence.date === '2026-07-15')?.status).toBe('completed')
    expect(occurrences.find((occurrence) => occurrence.date === '2026-08-15')?.status).toBe('planned')
  })

  it('applies an early recurring payment when it is resolved instead of on its due date', () => {
    const input = makeInput({
      today: '2026-07-12',
      balanceCorrections: [makeCorrection({ amount: 100_000, dateTime: '2026-07-12T09:00:00.000Z' })],
      checkpointOccurrenceResolutions: [{
        id: 'rent:2026-07-15',
        checkpointId: 'rent',
        occurrenceDate: '2026-07-15',
        status: 'completed',
        resolvedAt: '2026-07-12T10:00:00.000Z',
      }],
      checkpoints: [
        makeCheckpoint({
          id: 'rent',
          kind: 'rent',
          effect: 'outflow',
          amount: 95_000,
          dayOfMonth: 15,
          recurrence: 'monthly',
          createdAt: '2026-06-01T09:00:00.000Z',
        }),
      ],
    })

    const estimate = getCurrentBalanceEstimate(input)
    const forecast = buildDailyForecast(input)
    const dueDate = forecast.find((day) => day.date === '2026-07-15')

    expect(estimate.amount).toBe(5_000)
    expect(dueDate?.outflowsTotal).toBe(0)
    expect(dueDate?.endingBalance).toBe(5_000)
  })

  it('applies one-time inflows and outflows when completed early instead of on their due dates', () => {
    const input = makeInput({
      today: '2026-07-12',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-07-12T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({
          id: 'bonus',
          title: 'Bonus',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          date: '2026-07-15',
          recurrence: 'none',
          status: 'completed',
          resolvedAt: '2026-07-12T10:00:00.000Z',
          updatedAt: '2026-07-12T10:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill',
          title: 'Bill',
          kind: 'bill',
          effect: 'outflow',
          amount: 300,
          date: '2026-07-16',
          recurrence: 'none',
          status: 'completed',
          resolvedAt: '2026-07-12T11:00:00.000Z',
          updatedAt: '2026-07-12T11:00:00.000Z',
        }),
      ],
    })

    const estimate = getCurrentBalanceEstimate(input)
    const forecast = buildDailyForecast(input)

    expect(estimate.amount).toBe(1700)
    expect(forecast.find((day) => day.date === '2026-07-15')?.inflowsTotal).toBe(0)
    expect(forecast.find((day) => day.date === '2026-07-16')?.outflowsTotal).toBe(0)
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

  it('uses only the latest answer when duplicate check-ins exist for one date', () => {
    const estimate = getCurrentBalanceEstimate(makeInput({
      today: '2026-05-03',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-01T09:00:00.000Z' })],
      dailyCheckIns: [
        makeCheckIn({
          id: 'duplicate-older',
          date: '2026-05-02',
          status: 'over_limit',
          dailyLimitSnapshot: 40,
          deltaAmount: 10,
          recordedAt: '2026-05-02T20:00:00.000Z',
          updatedAt: '2026-05-02T20:00:00.000Z',
        }),
        makeCheckIn({
          id: 'duplicate-latest',
          date: '2026-05-02',
          status: 'over_limit',
          dailyLimitSnapshot: 35,
          deltaAmount: 20,
          recordedAt: '2026-05-02T21:00:00.000Z',
          updatedAt: '2026-05-02T21:00:00.000Z',
        }),
      ],
    }))

    expect(estimate.amount).toBe(940)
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

  it('subtracts detailed purchases from the captured limit for today only', () => {
    const settings = { ...TEST_SETTINGS, calculationMode: 'detailed' as const }
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-03',
      settings,
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-03T09:00:00.000Z' })],
      optionalExpenses: [
        makeExpense({
          amount: 25,
          date: '2026-05-03',
          dateTime: '2026-05-03T10:00:00.000Z',
          dailyLimitSnapshot: 100,
        }),
      ],
    }))

    expect(snapshot.dailySafeToSpend).toBe(75)
    expect(snapshot.dailySafeLimit).not.toBe(snapshot.dailySafeToSpend)
  })

  it('keeps a detailed daily overspend visible instead of clamping it to zero', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-03',
      settings: { ...TEST_SETTINGS, calculationMode: 'detailed' },
      optionalExpenses: [
        makeExpense({
          amount: 110,
          date: '2026-05-03',
          dailyLimitSnapshot: 100,
        }),
      ],
    }))

    expect(snapshot.dailySafeToSpend).toBe(-10)
  })

  it('starts a fresh detailed allowance on the next business date', () => {
    const settings = { ...TEST_SETTINGS, calculationMode: 'detailed' as const }
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-04',
      settings,
      optionalExpenses: [
        makeExpense({
          amount: 25,
          date: '2026-05-03',
          dailyLimitSnapshot: 100,
        }),
      ],
    }))

    expect(snapshot.dailySafeToSpend).toBe(snapshot.dailySafeLimit)
  })

  it('uses the explicit business date for expenses recorded around local midnight', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-04',
      settings: { ...TEST_SETTINGS, calculationMode: 'detailed' },
      optionalExpenses: [
        makeExpense({
          amount: 20,
          date: '2026-05-04',
          dateTime: '2026-05-03T21:30:00.000Z',
          dailyLimitSnapshot: 80,
        }),
      ],
    }))

    expect(snapshot.dailySafeToSpend).toBe(60)
  })

  it('does not apply detailed allowance tracking in simple mode', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-03',
      optionalExpenses: [
        makeExpense({ amount: 25, date: '2026-05-03', dailyLimitSnapshot: 100 }),
      ],
    }))

    expect(snapshot.dailySafeToSpend).toBe(snapshot.dailySafeLimit)
  })

  it('applies one-time cash movements after the anchor without double-counting the daily check-in', () => {
    const estimate = getCurrentBalanceEstimate(makeInput({
      today: '2026-05-03',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-01T09:00:00.000Z' })],
      dailyCheckIns: [
        makeCheckIn({ date: '2026-05-02', dailyLimitSnapshot: 50, recordedAt: '2026-05-02T21:00:00.000Z' }),
      ],
      cashMovements: [
        makeCashMovement({ direction: 'outflow', amount: 20, dateTime: '2026-05-02T14:00:00.000Z' }),
        makeCashMovement({ direction: 'inflow', amount: 100, dateTime: '2026-05-02T15:00:00.000Z' }),
      ],
    }))

    expect(estimate.amount).toBe(1080)
  })

  it('recalculates the safe limit after a one-time outflow and ignores movements before the anchor', () => {
    const baseInput = makeInput({
      today: '2026-05-03',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-03T09:00:00.000Z' })],
    })
    const baseline = calculateFinancialSnapshot(baseInput)
    const changed = calculateFinancialSnapshot({
      ...baseInput,
      cashMovements: [
        makeCashMovement({ amount: 500, dateTime: '2026-05-03T08:00:00.000Z' }),
        makeCashMovement({ amount: 300, dateTime: '2026-05-03T10:00:00.000Z' }),
      ],
    })

    expect(changed.currentBalance).toBe(700)
    expect(changed.dailySafeLimit).toBeLessThan(baseline.dailySafeLimit)
  })

  it('lowers the recurring limit for a one-time cash outflow but not for an inflow', () => {
    const checkpoints = [
      makeCheckpoint({
        id: 'salary',
        kind: 'income',
        effect: 'inflow',
        amount: 1000,
        recurrence: 'monthly',
        dayOfMonth: 20,
      }),
      makeCheckpoint({
        id: 'rent',
        kind: 'rent',
        effect: 'outflow',
        amount: 400,
        recurrence: 'monthly',
        dayOfMonth: 25,
      }),
    ]
    const baseInput = makeInput({
      today: '2026-06-05',
      balanceCorrections: [
        makeCorrection({ amount: 1000, dateTime: '2026-06-05T09:00:00.000Z' }),
      ],
      checkpoints,
    })
    const withOutflow = calculateFinancialSnapshot({
      ...baseInput,
      cashMovements: [
        makeCashMovement({
          direction: 'outflow',
          amount: 70,
          dateTime: '2026-06-05T10:00:00.000Z',
        }),
      ],
    })
    const withInflow = calculateFinancialSnapshot({
      ...baseInput,
      cashMovements: [
        makeCashMovement({
          direction: 'inflow',
          amount: 500,
          dateTime: '2026-06-05T10:00:00.000Z',
        }),
      ],
    })

    expect(calculateFinancialSnapshot(baseInput).dailySafeLimit).toBe(20)
    expect(withOutflow.dailySafeLimit).toBe(16.42)
    expect(withInflow.dailySafeLimit).toBe(20)
  })

  it('uses borrowed money for current liquidity and protects its linked payday repayment', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-05',
      balanceCorrections: [
        makeCorrection({ amount: 0, dateTime: '2026-06-05T09:00:00.000Z' }),
      ],
      cashMovements: [
        makeCashMovement({
          id: 'borrowed-money',
          direction: 'inflow',
          amount: 10_000,
          dateTime: '2026-06-05T10:00:00.000Z',
          borrowingRepaymentCheckpointId: 'borrowing-repayment',
        }),
      ],
      checkpoints: [
        makeCheckpoint({
          id: 'salary',
          kind: 'income',
          effect: 'inflow',
          amount: 100_000,
          recurrence: 'monthly',
          dayOfMonth: 15,
        }),
        makeCheckpoint({
          id: 'mandatory-payment',
          kind: 'mandatory_payment',
          effect: 'outflow',
          amount: 50_000,
          recurrence: 'monthly',
          dayOfMonth: 20,
        }),
        makeCheckpoint({
          id: 'borrowing-repayment',
          title: 'Borrowing repayment',
          kind: 'mandatory_payment',
          effect: 'outflow',
          amount: 10_000,
          date: '2026-06-15',
          recurrence: 'none',
          status: 'planned',
          linkedCashMovementId: 'borrowed-money',
        }),
      ],
    }))

    expect(snapshot.currentBalance).toBe(10_000)
    expect(snapshot.dailySafeLimit).toBe(1_000)
    expect(snapshot.recurringMonthly).toMatchObject({
      incomeTotal: 100_000,
      outflowTotal: 50_000,
      net: 50_000,
    })
    expect(snapshot.forecast.find((day) => day.date === '2026-06-15')).toMatchObject({
      inflowsTotal: 100_000,
      outflowsTotal: 10_000,
      checkpointIds: expect.arrayContaining(['salary', 'borrowing-repayment']),
    })
  })

  it('deducts a large purchase from financial protection without creating recovery debt', () => {
    const checkpoints = [
      makeCheckpoint({
        id: 'salary',
        kind: 'income',
        effect: 'inflow',
        amount: 100_000,
        recurrence: 'monthly',
        dayOfMonth: 15,
      }),
      makeCheckpoint({
        id: 'mandatory-payment',
        kind: 'mandatory_payment',
        effect: 'outflow',
        amount: 50_000,
        recurrence: 'monthly',
        dayOfMonth: 20,
      }),
    ]
    const baseInput = makeInput({
      today: '2026-06-05',
      balanceCorrections: [
        makeCorrection({ amount: 1_000_000, dateTime: '2026-06-05T09:00:00.000Z' }),
      ],
      checkpoints,
    })
    const baseline = calculateFinancialSnapshot(baseInput)
    const regularExpense = calculateFinancialSnapshot({
      ...baseInput,
      cashMovements: [
        makeCashMovement({
          direction: 'outflow',
          amount: 500_000,
          dateTime: '2026-06-05T10:00:00.000Z',
          fundingSource: 'daily_limit',
        }),
      ],
    })
    const protectionExpense = calculateFinancialSnapshot({
      ...baseInput,
      cashMovements: [
        makeCashMovement({
          direction: 'outflow',
          amount: 500_000,
          dateTime: '2026-06-05T10:00:00.000Z',
          fundingSource: 'financial_protection',
        }),
      ],
    })

    expect(regularExpense.currentBalance).toBe(500_000)
    expect(regularExpense.dailySafeLimit).toBe(0)
    expect(protectionExpense.currentBalance).toBe(500_000)
    expect(protectionExpense.dailySafeLimit).toBe(baseline.dailySafeLimit)
    expect(protectionExpense.minProjectedSurplus).toBeLessThan(baseline.minProjectedSurplus)
  })

  it('keeps the same-day check-in alongside an expense from financial protection', () => {
    const baseInput = makeInput({
      today: '2026-06-05',
      balanceCorrections: [
        makeCorrection({ amount: 1_000_000, dateTime: '2026-06-05T09:00:00.000Z' }),
      ],
      dailyCheckIns: [
        makeCheckIn({
          date: '2026-06-05',
          dailyLimitSnapshot: 1_000,
          estimatedSpendAmount: 1_000,
          recordedAt: '2026-06-05T20:00:00.000Z',
        }),
      ],
    })
    const regularExpense = getCurrentBalanceEstimate({
      ...baseInput,
      cashMovements: [
        makeCashMovement({
          direction: 'outflow',
          amount: 500_000,
          dateTime: '2026-06-05T10:00:00.000Z',
        }),
      ],
    })
    const protectionExpense = getCurrentBalanceEstimate({
      ...baseInput,
      cashMovements: [
        makeCashMovement({
          direction: 'outflow',
          amount: 500_000,
          dateTime: '2026-06-05T10:00:00.000Z',
          fundingSource: 'financial_protection',
        }),
      ],
    })

    expect(regularExpense.amount).toBe(500_000)
    expect(protectionExpense.amount).toBe(499_000)
  })

  it('carries a check-in overspend only until the next recurring income', () => {
    const checkpoints = [
      makeCheckpoint({
        id: 'salary',
        kind: 'income',
        effect: 'inflow',
        amount: 1000,
        recurrence: 'monthly',
        dayOfMonth: 28,
      }),
      makeCheckpoint({
        id: 'rent',
        kind: 'rent',
        effect: 'outflow',
        amount: 500,
        recurrence: 'monthly',
        dayOfMonth: 21,
      }),
    ]
    const checkIn = makeCheckIn({
      date: '2026-07-26',
      status: 'over_limit',
      dailyLimitSnapshot: 16.12,
      deltaAmount: 10,
      recordedAt: '2026-07-26T21:00:00.000Z',
    })
    const beforePayday = calculateFinancialSnapshot(makeInput({
      today: '2026-07-26',
      balanceCorrections: [
        makeCorrection({ amount: 1000, dateTime: '2026-07-26T09:00:00.000Z' }),
      ],
      checkpoints,
      dailyCheckIns: [checkIn],
    }))
    const onPayday = calculateFinancialSnapshot(makeInput({
      today: '2026-07-28',
      balanceCorrections: [
        makeCorrection({ amount: 1000, dateTime: '2026-07-26T09:00:00.000Z' }),
      ],
      checkpoints,
      dailyCheckIns: [checkIn],
    }))

    expect(beforePayday.dailySafeLimit).toBe(6.12)
    expect(onPayday.dailySafeLimit).toBe(16.12)
  })

  it('lets the latest balance correction reset earlier estimated and completed drift', () => {
    const estimate = getCurrentBalanceEstimate(makeInput({
      today: '2026-05-04',
      balanceCorrections: [makeCorrection({ amount: 500, dateTime: '2026-05-03T10:00:00.000Z' })],
      dailyCheckIns: [
        makeCheckIn({ date: '2026-05-02', dailyLimitSnapshot: 100, recordedAt: '2026-05-02T21:00:00.000Z' }),
      ],
      optionalExpenses: [
        makeExpense({ amount: 40, dateTime: '2026-05-02T12:00:00.000Z' }),
      ],
      checkpoints: [
        makeCheckpoint({
          id: 'paid-before-anchor',
          kind: 'bill',
          effect: 'outflow',
          amount: 80,
          date: '2026-05-02',
          status: 'completed',
          updatedAt: '2026-05-04T09:00:00.000Z',
        }),
      ],
    }))

    expect(estimate.amount).toBe(500)
  })

  it('turns only the selected savings goal into a monthly contribution', () => {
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
    expect(snapshot.activeTargetReserve).toBeNull()
    expect(snapshot.activeGoalContribution).toMatchObject({
      goalId: 'goal-a',
      contributionAmount: 500,
      contributionDate: '2026-05-01',
      status: 'planned',
    })
    expect(snapshot.dailySafeLimit).toBe(50)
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
    expect(snapshot.activeGoalContribution).toMatchObject({ status: 'overdue', contributionAmount: 500 })
    expect(snapshot.dailySafeLimit).toBe(100)
  })

  it('schedules the monthly goal contribution after the first income that leaves mandatory payments covered', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-07-01',
      balanceCorrections: [makeCorrection({ amount: 0, dateTime: '2026-07-01T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, lowDailyThreshold: 0.01, activePlanningTargetId: 'goal' },
      checkpoints: [
        makeCheckpoint({ id: 'advance', kind: 'income', effect: 'inflow', amount: 100, dayOfMonth: 5, recurrence: 'monthly' }),
        makeCheckpoint({ id: 'early-bills', kind: 'bill', effect: 'outflow', amount: 100, dayOfMonth: 10, recurrence: 'monthly' }),
        makeCheckpoint({ id: 'salary', kind: 'income', effect: 'inflow', amount: 300, dayOfMonth: 15, recurrence: 'monthly' }),
        makeCheckpoint({
          id: 'goal',
          title: 'Reserve',
          kind: 'saving_goal',
          effect: 'target_reserve',
          amount: 300,
          date: '2026-12-31',
          goal: { initialSavedAmount: 0 },
        }),
      ],
    }))

    expect(snapshot.activeGoalContribution).toMatchObject({
      contributionAmount: 50,
      contributionDate: '2026-07-15',
      difficulty: 'hard',
    })
    expect(snapshot.forecast.find((day) => day.date === '2026-07-15')?.outflowsTotal).toBe(50)
  })

  it('includes a pending contribution in the daily limit and labels an impossible month', () => {
    const base = makeInput({
      today: '2026-07-01',
      balanceCorrections: [makeCorrection({ amount: 0, dateTime: '2026-07-01T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, lowDailyThreshold: 1, activePlanningTargetId: 'goal' },
      checkpoints: [
        makeCheckpoint({ id: 'salary', kind: 'income', effect: 'inflow', amount: 100, dayOfMonth: 5, recurrence: 'monthly' }),
        makeCheckpoint({ id: 'rent', kind: 'rent', effect: 'outflow', amount: 100, dayOfMonth: 10, recurrence: 'monthly' }),
        makeCheckpoint({
          id: 'goal',
          kind: 'saving_goal',
          effect: 'target_reserve',
          amount: 60,
          date: '2026-12-31',
          goal: { initialSavedAmount: 0 },
        }),
      ],
    })
    const withGoal = calculateFinancialSnapshot(base)
    const withoutGoal = calculateFinancialSnapshot({
      ...base,
      settings: { ...base.settings, activePlanningTargetId: undefined },
    })

    expect(withGoal.dailySafeLimit).toBeLessThanOrEqual(withoutGoal.dailySafeLimit)
    expect(withGoal.activeGoalContribution).toMatchObject({
      contributionAmount: 10,
      contributionDate: '2026-07-05',
      difficulty: 'unfunded',
    })
  })

  it('applies a completed goal contribution to balance and progress without planning it twice', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-07-16',
      balanceCorrections: [makeCorrection({ amount: 500, dateTime: '2026-07-01T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, activePlanningTargetId: 'goal' },
      checkpointOccurrenceResolutions: [{
        id: 'goal:goal:2026-07-01',
        checkpointId: 'goal',
        occurrenceDate: '2026-07-01',
        status: 'completed',
        resolutionKind: 'goal_contribution',
        amount: 50,
        plannedDate: '2026-07-15',
        resolvedAt: '2026-07-15T12:00:00.000Z',
      }],
      checkpoints: [
        makeCheckpoint({
          id: 'goal',
          kind: 'saving_goal',
          effect: 'target_reserve',
          amount: 300,
          date: '2026-12-31',
          goal: { initialSavedAmount: 25 },
        }),
      ],
    }))

    expect(snapshot.currentBalance).toBe(450)
    expect(snapshot.activeGoalContribution).toMatchObject({
      savedAmount: 75,
      status: 'completed',
      contributionAmount: 50,
    })
    expect(snapshot.forecast[0]?.outflowsTotal).toBe(0)
  })

  it('keeps overdue planned outflows protected and marks danger', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-05-03',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-05-03T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ id: 'late-rent', title: 'Late rent', kind: 'rent', effect: 'outflow', amount: 200, date: '2026-05-01' }),
      ],
    }))

    expect(snapshot.overduePlannedOutflows).toHaveLength(1)
    expect(snapshot.protectedAmount).toBe(200)
    expect(snapshot.riskLevel).toBe('danger')
  })

  it('keeps old explicit one-time overdue outflows protected outside the forecast lookback', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-15',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-06-15T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ id: 'old-late-bill', title: 'Old late bill', kind: 'bill', effect: 'outflow', amount: 300, date: '2026-03-01' }),
      ],
    }))

    expect(snapshot.overduePlannedOutflows).toHaveLength(1)
    expect(snapshot.protectedAmount).toBe(300)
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

  it('does not turn generated monthly occurrences before app start into overdue danger', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-05',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-06-05T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({
          id: 'monthly-rent',
          kind: 'rent',
          effect: 'outflow',
          amount: 500,
          recurrence: 'monthly',
          dayOfMonth: 1,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.overduePlannedOutflows).toHaveLength(0)
    expect(snapshot.riskLevel).not.toBe('danger')
  })

  it('warns when no future income or active target exists', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 100, dateTime: '2026-06-01T09:00:00.000Z' })],
      checkpoints: [],
    }))

    expect(snapshot.planningWindow.mode).toBe('fallback')
    expect(snapshot.riskLevel).toBe('warning')
  })

  it('marks a negative current balance as danger', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: -20, dateTime: '2026-06-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 100, date: '2026-06-10' }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(0)
    expect(snapshot.riskLevel).toBe('danger')
    expect(snapshot.firstNegativeDate).toBe('2026-06-01')
  })

  it('returns zero when current free cash is fully protected', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 100, dateTime: '2026-06-01T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, lowDailyThreshold: 0 },
      checkpoints: [
        makeCheckpoint({ kind: 'bill', effect: 'outflow', amount: 100, date: '2026-06-01' }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(0)
    expect(snapshot.firstNegativeDate).toBeNull()
  })

  it('aggregates multiple obligations on the same day', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 500, dateTime: '2026-06-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ id: 'income', kind: 'income', effect: 'inflow', amount: 1000, date: '2026-06-10' }),
        makeCheckpoint({ id: 'bill-a', kind: 'bill', effect: 'outflow', amount: 100, date: '2026-06-05' }),
        makeCheckpoint({ id: 'bill-b', kind: 'debt_payment', effect: 'outflow', amount: 150, date: '2026-06-05' }),
      ],
    }))

    expect(snapshot.forecast.find((day) => day.date === '2026-06-05')?.outflowsTotal).toBe(250)
    expect(snapshot.dailySafeLimit).toBe(27.77)
    expect(snapshot.firstNegativeDate).toBeNull()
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
        makeCheckpoint({ kind: 'rent', effect: 'outflow', amount: 800, date: '2026-06-10' }),
      ],
    })

    const result = simulatePurchase(input, { amount: 70 })

    expect(result.isTechnicallyAffordable).toBe(true)
    expect(result.isPracticallyDangerous).toBe(true)
    expect(result.dailyLimitAfterPurchase).toBeLessThan(TEST_SETTINGS.lowDailyThreshold)
  })

  it('uses purchase overspend as recovery debt until the next recurring income', () => {
    const input = makeInput({
      today: '2026-06-05',
      balanceCorrections: [
        makeCorrection({ amount: 1000, dateTime: '2026-06-05T09:00:00.000Z' }),
      ],
      checkpoints: [
        makeCheckpoint({
          id: 'salary-5',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 5,
        }),
        makeCheckpoint({
          id: 'salary-20',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 20,
        }),
        makeCheckpoint({
          id: 'bill-19',
          kind: 'bill',
          effect: 'outflow',
          amount: 100,
          recurrence: 'monthly',
          dayOfMonth: 19,
        }),
        makeCheckpoint({
          id: 'rent-25',
          kind: 'rent',
          effect: 'outflow',
          amount: 1100,
          recurrence: 'monthly',
          dayOfMonth: 25,
        }),
        makeCheckpoint({
          id: 'bill-27',
          kind: 'bill',
          effect: 'outflow',
          amount: 200,
          recurrence: 'monthly',
          dayOfMonth: 27,
        }),
      ],
    })

    const result = simulatePurchase(input, { amount: 70 })

    expect(result.dailyLimitBeforePurchase).toBe(20)
    expect(result.dailyLimitAfterPurchase).toBe(16.42)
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

  it('extends the affordability horizon to include a future purchase date', () => {
    const result = simulatePurchase(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-06-01T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, forecastHorizonDays: 5, lowDailyThreshold: 0 },
      checkpoints: [],
    }), { amount: 900, date: '2026-07-20' })

    expect(result.snapshot.forecast.at(-1)?.date).toBe('2026-07-20')
    expect(result.dailyLimitAfterPurchase).toBe(2)
    expect(result.isTechnicallyAffordable).toBe(true)
  })

  it('applies same-day income before protected outflow and purchase in simulation', () => {
    const result = simulatePurchase(makeInput({
      today: '2026-08-01',
      balanceCorrections: [makeCorrection({ amount: 100, dateTime: '2026-08-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 500, date: '2026-08-01' }),
        makeCheckpoint({ kind: 'rent', effect: 'outflow', amount: 300, date: '2026-08-01' }),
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

  it('marks structurally negative monthly recurring plans as danger', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-07',
      balanceCorrections: [makeCorrection({ amount: 140, dateTime: '2026-06-07T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({
          id: 'salary',
          kind: 'income',
          effect: 'inflow',
          amount: 120,
          recurrence: 'monthly',
          dayOfMonth: 10,
          createdAt: '2026-06-07T09:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'rent',
          kind: 'rent',
          effect: 'outflow',
          amount: 120,
          recurrence: 'monthly',
          dayOfMonth: 12,
          createdAt: '2026-06-07T09:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'credit-a',
          kind: 'debt_payment',
          effect: 'outflow',
          amount: 80,
          recurrence: 'monthly',
          dayOfMonth: 18,
          createdAt: '2026-06-07T09:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'credit-b',
          kind: 'bill',
          effect: 'outflow',
          amount: 51,
          recurrence: 'monthly',
          dayOfMonth: 25,
          createdAt: '2026-06-07T09:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(0)
    expect(snapshot.riskLevel).toBe('danger')
    expect(snapshot.recurringMonthly.incomeTotal).toBe(120)
    expect(snapshot.recurringMonthly.outflowTotal).toBe(251)
    expect(snapshot.recurringMonthly.shortfall).toBe(131)
    expect(snapshot.dangerReasons).toContain('Monthly recurring checkpoints spend 131 more than monthly recurring income.')
  })

  it('reserves first-half surplus for known second-half monthly shortfalls', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-05',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-06-05T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, forecastHorizonDays: 35 },
      checkpoints: [
        // The current balance already includes the income received on the 5th.
        makeCheckpoint({
          id: 'salary-5',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 5,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'salary-20',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 20,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-19',
          kind: 'bill',
          effect: 'outflow',
          amount: 100,
          recurrence: 'monthly',
          dayOfMonth: 19,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'rent-25',
          kind: 'rent',
          effect: 'outflow',
          amount: 1100,
          recurrence: 'monthly',
          dayOfMonth: 25,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-27',
          kind: 'bill',
          effect: 'outflow',
          amount: 200,
          recurrence: 'monthly',
          dayOfMonth: 27,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(20)
    expect(snapshot.firstNegativeDate).toBeNull()
    expect(snapshot.riskLevel).toBe('safe')
  })

  it('uses the prefix liquidity cap for the canonical day-10 monthly example', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-10',
      balanceCorrections: [makeCorrection({ amount: 600, dateTime: '2026-06-10T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, forecastHorizonDays: 20 },
      checkpoints: [
        // The current balance already includes the income received on the 5th.
        makeCheckpoint({
          id: 'salary-5',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 5,
          createdAt: '2026-06-11T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'salary-20',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 20,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-19',
          kind: 'bill',
          effect: 'outflow',
          amount: 100,
          recurrence: 'monthly',
          dayOfMonth: 19,
          createdAt: '2026-06-11T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'rent-25',
          kind: 'rent',
          effect: 'outflow',
          amount: 1100,
          recurrence: 'monthly',
          dayOfMonth: 25,
          createdAt: '2026-06-11T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-27',
          kind: 'bill',
          effect: 'outflow',
          amount: 200,
          recurrence: 'monthly',
          dayOfMonth: 27,
          createdAt: '2026-06-11T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(9.52)
    expect(snapshot.firstNegativeDate).toBeNull()
  })

  it('keeps the monthly daily limit after the second income arrives', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-20',
      balanceCorrections: [makeCorrection({ amount: 1600, dateTime: '2026-06-20T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, forecastHorizonDays: 20 },
      checkpoints: [
        makeCheckpoint({
          id: 'salary-5',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 5,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        // The current balance already includes the income received on the 20th.
        makeCheckpoint({
          id: 'salary-20',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 20,
          createdAt: '2026-06-21T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-19',
          kind: 'bill',
          effect: 'outflow',
          amount: 100,
          recurrence: 'monthly',
          dayOfMonth: 19,
          createdAt: '2026-06-20T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'rent-25',
          kind: 'rent',
          effect: 'outflow',
          amount: 1100,
          recurrence: 'monthly',
          dayOfMonth: 25,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-27',
          kind: 'bill',
          effect: 'outflow',
          amount: 200,
          recurrence: 'monthly',
          dayOfMonth: 27,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(20)
    expect(snapshot.forecast.find((day) => day.date === '2026-06-25')?.discretionarySpend).toBe(20)
    expect(snapshot.forecast.find((day) => day.date === '2026-07-04')?.discretionarySpend).toBe(20)
    expect(snapshot.firstNegativeDate).toBeNull()
  })

  it('caps the monthly daily limit when current cash cannot reach the next recurring income', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 40, dateTime: '2026-06-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({
          id: 'salary-5',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 5,
          createdAt: '2026-06-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'salary-20',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 20,
          createdAt: '2026-06-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'before-income-bill',
          kind: 'bill',
          effect: 'outflow',
          amount: 30,
          date: '2026-06-03',
          recurrence: 'none',
        }),
        makeCheckpoint({
          id: 'bill-19',
          kind: 'bill',
          effect: 'outflow',
          amount: 100,
          recurrence: 'monthly',
          dayOfMonth: 19,
          createdAt: '2026-06-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'rent-25',
          kind: 'rent',
          effect: 'outflow',
          amount: 1100,
          recurrence: 'monthly',
          dayOfMonth: 25,
          createdAt: '2026-06-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-27',
          kind: 'bill',
          effect: 'outflow',
          amount: 200,
          recurrence: 'monthly',
          dayOfMonth: 27,
          createdAt: '2026-06-01T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(2.5)
    expect(snapshot.firstNegativeDate).toBeNull()
  })

  it('does not add a future one-time income to the monthly daily limit', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-05',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-06-05T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, forecastHorizonDays: 35 },
      checkpoints: [
        // The current balance already includes the income received on the 5th.
        makeCheckpoint({
          id: 'salary-5',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 5,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'salary-20',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 20,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bonus',
          kind: 'income',
          effect: 'inflow',
          amount: 300,
          date: '2026-06-10',
          recurrence: 'none',
        }),
        makeCheckpoint({
          id: 'bill-19',
          kind: 'bill',
          effect: 'outflow',
          amount: 100,
          recurrence: 'monthly',
          dayOfMonth: 19,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'rent-25',
          kind: 'rent',
          effect: 'outflow',
          amount: 1100,
          recurrence: 'monthly',
          dayOfMonth: 25,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-27',
          kind: 'bill',
          effect: 'outflow',
          amount: 200,
          recurrence: 'monthly',
          dayOfMonth: 27,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(20)
    expect(snapshot.forecast.find((day) => day.date === '2026-06-10')?.inflowsTotal).toBe(300)
    expect(snapshot.forecast.find((day) => day.date === '2026-06-25')?.discretionarySpend).toBe(20)
    expect(snapshot.firstNegativeDate).toBeNull()
  })

  it('does not add an earlier one-time income to the monthly daily limit', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-06',
      balanceCorrections: [makeCorrection({ amount: 2000, dateTime: '2026-06-06T09:00:00.000Z' })],
      settings: { ...TEST_SETTINGS, forecastHorizonDays: 35 },
      checkpoints: [
        // The current balance already includes the income received on the 5th.
        makeCheckpoint({
          id: 'salary-5',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 5,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'salary-20',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 20,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'one-time-income',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          date: '2026-06-05',
          recurrence: 'none',
        }),
        makeCheckpoint({
          id: 'bill-19',
          kind: 'bill',
          effect: 'outflow',
          amount: 100,
          recurrence: 'monthly',
          dayOfMonth: 19,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'rent-25',
          kind: 'rent',
          effect: 'outflow',
          amount: 1100,
          recurrence: 'monthly',
          dayOfMonth: 25,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-27',
          kind: 'bill',
          effect: 'outflow',
          amount: 200,
          recurrence: 'monthly',
          dayOfMonth: 27,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(20)
    expect(snapshot.firstNegativeDate).toBeNull()
  })

  it('recovers a one-time outflow before payday without letting one-time income offset it', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-05',
      balanceCorrections: [makeCorrection({ amount: 120, dateTime: '2026-06-05T09:00:00.000Z' })],
      checkpoints: [
        // The current balance already includes the income received on the 5th.
        makeCheckpoint({
          id: 'salary-5',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 5,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'salary-20',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 20,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bonus',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          date: '2026-06-10',
          recurrence: 'none',
        }),
        makeCheckpoint({
          id: 'before-bonus-bill',
          kind: 'bill',
          effect: 'outflow',
          amount: 10,
          date: '2026-06-08',
          recurrence: 'none',
        }),
        makeCheckpoint({
          id: 'bill-19',
          kind: 'bill',
          effect: 'outflow',
          amount: 100,
          recurrence: 'monthly',
          dayOfMonth: 19,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'rent-25',
          kind: 'rent',
          effect: 'outflow',
          amount: 1100,
          recurrence: 'monthly',
          dayOfMonth: 25,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-27',
          kind: 'bill',
          effect: 'outflow',
          amount: 200,
          recurrence: 'monthly',
          dayOfMonth: 27,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(19.28)
    expect(snapshot.firstNegativeDate).toBeNull()
  })

  it('does not add next-month one-time income to the current monthly daily limit', () => {
    const snapshot = calculateFinancialSnapshot(makeInput({
      today: '2026-06-05',
      balanceCorrections: [makeCorrection({ amount: 1000, dateTime: '2026-06-05T09:00:00.000Z' })],
      checkpoints: [
        // The current balance already includes the income received on the 5th.
        makeCheckpoint({
          id: 'salary-5',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 5,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'salary-20',
          kind: 'income',
          effect: 'inflow',
          amount: 1000,
          recurrence: 'monthly',
          dayOfMonth: 20,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'next-month-bonus',
          kind: 'income',
          effect: 'inflow',
          amount: 300,
          date: '2026-07-02',
          recurrence: 'none',
        }),
        makeCheckpoint({
          id: 'bill-19',
          kind: 'bill',
          effect: 'outflow',
          amount: 100,
          recurrence: 'monthly',
          dayOfMonth: 19,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'rent-25',
          kind: 'rent',
          effect: 'outflow',
          amount: 1100,
          recurrence: 'monthly',
          dayOfMonth: 25,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
        makeCheckpoint({
          id: 'bill-27',
          kind: 'bill',
          effect: 'outflow',
          amount: 200,
          recurrence: 'monthly',
          dayOfMonth: 27,
          createdAt: '2026-06-06T00:00:00.000Z',
        }),
      ],
    }))

    expect(snapshot.dailySafeLimit).toBe(20)
    expect(snapshot.firstNegativeDate).toBeNull()
  })

  it('marks purchase not affordable when active-window projection fails', () => {
    const result = simulatePurchase(makeInput({
      today: '2026-06-01',
      balanceCorrections: [makeCorrection({ amount: 500, dateTime: '2026-06-01T09:00:00.000Z' })],
      checkpoints: [
        makeCheckpoint({ kind: 'income', effect: 'inflow', amount: 1000, date: '2026-06-15' }),
        makeCheckpoint({ kind: 'rent', effect: 'outflow', amount: 400, date: '2026-06-10' }),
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

  it('uses explicit non-reserve planning targets when settings reference them', () => {
    const window = getActivePlanningWindow(makeInput({
      today: '2026-05-01',
      settings: { ...TEST_SETTINGS, activePlanningTargetId: 'rent' },
      checkpoints: [
        makeCheckpoint({ id: 'rent', effect: 'outflow', kind: 'rent', amount: 700, date: '2026-05-05' }),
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
