import { describe, expect, it } from 'vitest'

import { DEFAULT_SETTINGS } from '@/domain/constants'
import {
  calculateCurrentBalance,
  calculateDailySafeToSpend,
  calculateFinancialSnapshot,
  calculateFreeCashBeforeNextIncome,
  calculateProtectedObligations,
  checkAffordability,
  createFinancialPlan,
  findNextIncomeBoundary,
} from '@/domain/engine/calculation-engine'
import type { Expense, IncomeEvent, Obligation, Settings } from '@/domain/types'

const TEST_SETTINGS: Settings = {
  ...DEFAULT_SETTINGS,
  reserveBuffer: 0,
  lowDailyThreshold: 20,
}

function makeIncome(overrides: Partial<IncomeEvent>): IncomeEvent {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    title: overrides.title ?? 'Income',
    amount: overrides.amount ?? 0,
    date: overrides.date ?? '2026-01-01',
    status: overrides.status ?? 'planned',
    recurrence: overrides.recurrence ?? 'none',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function makeObligation(overrides: Partial<Obligation>): Obligation {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    title: overrides.title ?? 'Obligation',
    amount: overrides.amount ?? 0,
    dueDate: overrides.dueDate ?? '2026-01-01',
    type: overrides.type ?? 'other',
    priority: overrides.priority ?? 'normal',
    recurrence: overrides.recurrence ?? 'none',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function makeExpense(overrides: Partial<Expense>): Expense {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    amount: overrides.amount ?? 0,
    date: overrides.date ?? '2026-01-01',
    categoryId: overrides.categoryId ?? 'other',
    necessity: overrides.necessity ?? 'optional',
    note: overrides.note,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

// Scenarios covered:
// 1. Base salary/debt example from calculation-rules.md
// 2. Multiple obligations between paychecks on different dates
// 3. Multiple obligations on the same day are summed
// 4. Overspending today lowers the daily allowance tomorrow
// 5. Purchase is affordable
// 6. Purchase is technically affordable but leaves too little per day
// 7. Purchase causes negative projected balance
// 8. Purchase exactly exhausts free cash
// 9. No future income
// 10. Zero free cash
// 11. Negative free cash
// 12. Rounding edge cases
// 13. Multiple events on the same day

describe('calculateFinancialSnapshot', () => {
  it('matches the base salary and debt example with multiple obligations', () => {
    const snapshot = calculateFinancialSnapshot({
      today: '2026-02-01',
      settings: TEST_SETTINGS,
      incomes: [
        makeIncome({ amount: 3000, date: '2026-02-01', status: 'received' }),
        makeIncome({ amount: 3000, date: '2026-02-16', status: 'planned' }),
      ],
      obligations: [
        makeObligation({ amount: 600, dueDate: '2026-02-05', type: 'rent' }),
        makeObligation({ amount: 400, dueDate: '2026-02-12', type: 'credit_card' }),
      ],
      expenses: [makeExpense({ amount: 1000, date: '2026-02-01' })],
    })

    expect(snapshot.currentBalance).toBe(2000)
    expect(snapshot.protectedBeforeNextIncome).toBe(1000)
    expect(snapshot.freeCashBeforeNextIncome).toBe(1000)
    expect(snapshot.dailySafeToSpend).toBe(66)
    expect(snapshot.riskLevel).toBe('safe')
  })

  it('protects multiple obligations spread across the period before next paycheck', () => {
    const snapshot = calculateFinancialSnapshot({
      today: '2026-02-02',
      settings: TEST_SETTINGS,
      incomes: [
        makeIncome({ amount: 3000, date: '2026-02-01', status: 'received' }),
        makeIncome({ amount: 3000, date: '2026-02-15', status: 'planned' }),
      ],
      obligations: [
        makeObligation({ amount: 1000, dueDate: '2026-02-05', type: 'rent' }),
        makeObligation({ amount: 1000, dueDate: '2026-02-12', type: 'credit_card' }),
        makeObligation({ amount: 1000, dueDate: '2026-02-21', type: 'loan' }),
      ],
      expenses: [],
    })

    expect(snapshot.protectedObligations.map((item) => item.dueDate)).toEqual([
      '2026-02-05',
      '2026-02-12',
    ])
    expect(snapshot.protectedBeforeNextIncome).toBe(2000)
    expect(snapshot.dailySafeToSpend).toBe(76)
  })

  it('sums multiple obligations on the same day', () => {
    const snapshot = calculateFinancialSnapshot({
      today: '2026-03-10',
      settings: TEST_SETTINGS,
      incomes: [
        makeIncome({ amount: 2200, date: '2026-03-08', status: 'received' }),
        makeIncome({ amount: 2200, date: '2026-03-20', status: 'planned' }),
      ],
      obligations: [
        makeObligation({ amount: 300, dueDate: '2026-03-12' }),
        makeObligation({ amount: 250, dueDate: '2026-03-12' }),
        makeObligation({ amount: 500, dueDate: '2026-03-18' }),
      ],
      expenses: [makeExpense({ amount: 400, date: '2026-03-09' })],
    })

    expect(snapshot.protectedBeforeNextIncome).toBe(1050)
    expect(snapshot.protectedObligations).toHaveLength(3)
  })

  it('reduces tomorrow allowance after overspending today', () => {
    const baseInput = {
      settings: TEST_SETTINGS,
      incomes: [
        makeIncome({ amount: 2500, date: '2026-04-01', status: 'received' }),
        makeIncome({ amount: 2500, date: '2026-04-15', status: 'planned' }),
      ],
      obligations: [makeObligation({ amount: 600, dueDate: '2026-04-10' })],
    }

    const tomorrowWithoutOverspending = calculateFinancialSnapshot({
      ...baseInput,
      today: '2026-04-06',
      expenses: [],
    })
    const tomorrowAfterOverspending = calculateFinancialSnapshot({
      ...baseInput,
      today: '2026-04-06',
      expenses: [makeExpense({ amount: 300, date: '2026-04-05' })],
    })

    expect(tomorrowAfterOverspending.dailySafeToSpend).toBeLessThan(
      tomorrowWithoutOverspending.dailySafeToSpend,
    )
  })

  it('marks warning when no future income exists', () => {
    const snapshot = calculateFinancialSnapshot({
      today: '2026-05-05',
      settings: TEST_SETTINGS,
      incomes: [makeIncome({ amount: 1000, date: '2026-05-01', status: 'received' })],
      obligations: [makeObligation({ amount: 150, dueDate: '2026-05-10' })],
      expenses: [makeExpense({ amount: 200, date: '2026-05-03' })],
    })

    expect(snapshot.nextIncomeDate).toBeNull()
    expect(snapshot.riskLevel).toBe('warning')
  })

  it('clamps daily allowance to zero when free cash is zero', () => {
    const snapshot = calculateFinancialSnapshot({
      today: '2026-06-01',
      settings: TEST_SETTINGS,
      incomes: [
        makeIncome({ amount: 1000, date: '2026-06-01', status: 'received' }),
        makeIncome({ amount: 1000, date: '2026-06-11', status: 'planned' }),
      ],
      obligations: [makeObligation({ amount: 1000, dueDate: '2026-06-03' })],
      expenses: [],
    })

    expect(snapshot.freeCashBeforeNextIncome).toBe(0)
    expect(snapshot.dailySafeToSpend).toBe(0)
    expect(snapshot.riskLevel).toBe('danger')
  })

  it('marks danger when free cash is negative', () => {
    const snapshot = calculateFinancialSnapshot({
      today: '2026-06-01',
      settings: TEST_SETTINGS,
      incomes: [
        makeIncome({ amount: 800, date: '2026-06-01', status: 'received' }),
        makeIncome({ amount: 1000, date: '2026-06-11', status: 'planned' }),
      ],
      obligations: [makeObligation({ amount: 900, dueDate: '2026-06-04' })],
      expenses: [],
    })

    expect(snapshot.freeCashBeforeNextIncome).toBe(-100)
    expect(snapshot.dailySafeToSpend).toBe(0)
    expect(snapshot.riskLevel).toBe('danger')
  })

  it('supports nearest rounding mode edge cases', () => {
    const snapshot = calculateFinancialSnapshot({
      today: '2026-07-01',
      settings: { ...TEST_SETTINGS, roundingMode: 'nearest' },
      incomes: [
        makeIncome({ amount: 100, date: '2026-07-01', status: 'received' }),
        makeIncome({ amount: 100, date: '2026-07-04', status: 'planned' }),
      ],
      obligations: [],
      expenses: [],
    })

    expect(snapshot.dailySafeToSpend).toBe(33)
  })

  it('handles multiple income and expense events on the same day', () => {
    const snapshot = calculateFinancialSnapshot({
      today: '2026-08-10',
      settings: TEST_SETTINGS,
      incomes: [
        makeIncome({ amount: 800, date: '2026-08-09', status: 'received' }),
        makeIncome({ amount: 200, date: '2026-08-09', status: 'received' }),
        makeIncome({ amount: 1500, date: '2026-08-20', status: 'planned' }),
      ],
      obligations: [makeObligation({ amount: 300, dueDate: '2026-08-14' })],
      expenses: [
        makeExpense({ amount: 120, date: '2026-08-10' }),
        makeExpense({ amount: 80, date: '2026-08-10' }),
      ],
    })

    expect(snapshot.currentBalance).toBe(800)
    expect(snapshot.dailySafeToSpend).toBe(50)
  })
})

describe('public engine helpers', () => {
  const helperInput = {
    today: '2026-10-01',
    settings: TEST_SETTINGS,
    incomes: [
      makeIncome({ amount: 2000, date: '2026-09-30', status: 'received' }),
      makeIncome({ amount: 2000, date: '2026-10-15', status: 'planned' }),
    ],
    obligations: [
      makeObligation({ amount: 400, dueDate: '2026-10-05' }),
      makeObligation({ amount: 300, dueDate: '2026-10-12' }),
    ],
    expenses: [makeExpense({ amount: 250, date: '2026-09-30' })],
  }

  it('exposes modular helpers for boundary, protection, free cash and daily safe spend', () => {
    const balance = calculateCurrentBalance(helperInput)
    const boundary = findNextIncomeBoundary(helperInput)
    const protectedSummary = calculateProtectedObligations(helperInput)
    const freeCash = calculateFreeCashBeforeNextIncome(helperInput)
    const dailySafe = calculateDailySafeToSpend(helperInput)
    const plan = createFinancialPlan(helperInput)

    expect(balance).toBe(1750)
    expect(boundary.nextIncomeDate).toBe('2026-10-15')
    expect(boundary.boundaryType).toBe('next_income')
    expect(protectedSummary.total).toBe(700)
    expect(freeCash).toBe(1050)
    expect(dailySafe.amount).toBe(75)
    expect(plan.dailySafeToSpend).toBe(75)
  })
})

describe('checkAffordability', () => {
  const baseInput = {
    today: '2026-09-01',
    settings: TEST_SETTINGS,
    incomes: [
      makeIncome({ amount: 1800, date: '2026-08-30', status: 'received' }),
      makeIncome({ amount: 1800, date: '2026-09-15', status: 'planned' }),
    ],
    obligations: [
      makeObligation({ amount: 500, dueDate: '2026-09-05' }),
      makeObligation({ amount: 300, dueDate: '2026-09-10' }),
    ],
    expenses: [makeExpense({ amount: 200, date: '2026-08-31' })],
  }

  it('returns affordable when projected balance stays non-negative', () => {
    const result = checkAffordability({ ...baseInput, amount: 100 })

    expect(result.isAffordable).toBe(true)
    expect(result.firstNegativeDate).toBeNull()
    expect(result.newDailySafeToSpend).toBeGreaterThan(0)
  })

  it('can stay technically affordable while dropping into warning range', () => {
    const result = checkAffordability({ ...baseInput, amount: 620 })

    expect(result.isAffordable).toBe(true)
    expect(result.warningLevel).toBe('warning')
    expect(result.newDailySafeToSpend).toBeLessThanOrEqual(TEST_SETTINGS.lowDailyThreshold)
  })

  it('returns not affordable when purchase creates a negative balance', () => {
    const result = checkAffordability({ ...baseInput, amount: 1300 })

    expect(result.isAffordable).toBe(false)
    expect(result.firstNegativeDate).not.toBeNull()
  })

  it('treats a purchase that exactly exhausts free cash as affordable but risky', () => {
    const result = checkAffordability({ ...baseInput, amount: 800 })

    expect(result.isAffordable).toBe(true)
    expect(result.remainingFreeCash).toBe(0)
    expect(result.newDailySafeToSpend).toBe(0)
    expect(result.warningLevel).toBe('danger')
  })
})
