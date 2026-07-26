import { describe, expect, it } from 'vitest'

import {
  classifyDailyCheckInSpend,
  getDailyCheckInSpendAmount,
} from '@/domain/daily-check-ins'

describe('daily check-in spend classification', () => {
  it.each([
    {
      amount: 0,
      dailyLimit: 20,
      expected: { status: 'under_limit', deltaAmount: 20 },
    },
    {
      amount: 20,
      dailyLimit: 20,
      expected: { status: 'within_limit', deltaAmount: undefined },
    },
    {
      amount: 60,
      dailyLimit: 20,
      expected: { status: 'over_limit', deltaAmount: 40 },
    },
    {
      amount: 18.11,
      dailyLimit: 20.25,
      expected: { status: 'under_limit', deltaAmount: 2.14 },
    },
  ])('maps $amount against a $dailyLimit limit', ({ amount, dailyLimit, expected }) => {
    expect(classifyDailyCheckInSpend(dailyLimit, amount)).toEqual(expected)
  })

  it('round-trips the entered spend through the stored status and delta', () => {
    const dailyLimitSnapshot = 16.12
    const estimatedSpendAmount = 28.37
    const classification = classifyDailyCheckInSpend(
      dailyLimitSnapshot,
      estimatedSpendAmount,
    )

    expect(getDailyCheckInSpendAmount({
      dailyLimitSnapshot,
      ...classification,
    })).toBeCloseTo(estimatedSpendAmount)
  })

  it('does not produce a negative estimated spend', () => {
    expect(classifyDailyCheckInSpend(20, -5)).toEqual({
      status: 'under_limit',
      deltaAmount: 20,
    })
  })
})
