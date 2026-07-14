import { describe, expect, it } from 'vitest'

import { calculateDebtProjection } from '@/domain/debt-analysis'
import type { FinancialCheckpoint } from '@/domain/types'

function makeDebt(overrides: Partial<FinancialCheckpoint> = {}): FinancialCheckpoint {
  return {
    id: 'debt-1',
    title: 'Loan',
    kind: 'debt_payment',
    effect: 'outflow',
    amount: 100,
    dayOfMonth: 15,
    recurrence: 'monthly',
    status: 'planned',
    debt: {
      productType: 'installment_loan',
      payoffAmount: 1000,
      plannedEndDate: '2027-06-30',
    },
    createdAt: '2026-07-01T00:00:00.000Z',
    updatedAt: '2026-07-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('debt projection', () => {
  it('compares future scheduled payments with the full payoff amount', () => {
    expect(calculateDebtProjection(makeDebt(), '2026-07-14')).toEqual({
      payoffAmount: 1000,
      potentialDifference: 200,
      remainingPaymentCount: 12,
      remainingPaymentsTotal: 1200,
      scheduleShortfall: 0,
    })
  })

  it('does not count the current month after its payment day has passed', () => {
    expect(calculateDebtProjection(makeDebt(), '2026-07-16')).toMatchObject({
      potentialDifference: 100,
      remainingPaymentCount: 11,
      remainingPaymentsTotal: 1100,
    })
  })

  it('reports inconsistent schedules instead of presenting a negative overpayment', () => {
    expect(calculateDebtProjection(makeDebt({
      amount: 50,
      debt: {
        productType: 'installment_loan',
        payoffAmount: 1000,
        plannedEndDate: '2026-08-31',
      },
    }), '2026-07-14')).toMatchObject({
      potentialDifference: 0,
      remainingPaymentCount: 2,
      remainingPaymentsTotal: 100,
      scheduleShortfall: 900,
    })
  })

  it('returns zero scheduled payments when the planned end date is already past', () => {
    expect(calculateDebtProjection(makeDebt({
      debt: {
        productType: 'installment_loan',
        payoffAmount: 1000,
        plannedEndDate: '2026-06-30',
      },
    }), '2026-07-14')).toMatchObject({
      potentialDifference: 0,
      remainingPaymentCount: 0,
      remainingPaymentsTotal: 0,
      scheduleShortfall: 1000,
    })
  })

  it('does not estimate the cost of a revolving credit card', () => {
    expect(calculateDebtProjection(makeDebt({
      debt: { productType: 'credit_card' },
    }), '2026-07-14')).toBeNull()
  })

  it('does not analyze a regular payment as credit debt', () => {
    expect(calculateDebtProjection(makeDebt({ kind: 'mandatory_payment', debt: undefined }), '2026-07-14')).toBeNull()
  })
})
