import { describe, expect, it } from 'vitest'

import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { buildForecastTimeline, summarizeForecast } from '@/features/forecast/forecast-model'

const snapshot: CalculationSnapshot = {
  today: '2026-04-10',
  currentBalance: 1000,
  nextIncomeDate: '2026-04-15',
  nextIncomeAmount: 1500,
  boundaryDate: '2026-04-15',
  protectedBeforeNextIncome: 400,
  protectedObligations: [],
  freeCashBeforeNextIncome: 600,
  dailySafeToSpend: 120,
  daysUntilNextIncome: 5,
  divisor: 5,
  riskLevel: 'warning',
  warningReasons: [],
  firstNegativeDate: '2026-04-13',
  forecast: [
    {
      date: '2026-04-10',
      startingBalance: 1000,
      incomesTotal: 0,
      obligationsTotal: 0,
      expensesTotal: 100,
      endingBalance: 900,
    },
    {
      date: '2026-04-11',
      startingBalance: 900,
      incomesTotal: 300,
      obligationsTotal: 0,
      expensesTotal: 0,
      endingBalance: 1200,
    },
    {
      date: '2026-04-13',
      startingBalance: 1200,
      incomesTotal: 0,
      obligationsTotal: 1400,
      expensesTotal: 0,
      endingBalance: -200,
    },
  ],
}

describe('forecast-model', () => {
  it('builds a timeline with net changes and tones', () => {
    const timeline = buildForecastTimeline(snapshot)

    expect(timeline.map((day) => day.netChange)).toEqual([-100, 300, -1400])
    expect(timeline.map((day) => day.tone)).toEqual(['warning', 'safe', 'danger'])
  })

  it('summarizes the lowest balance and projected totals', () => {
    const summary = summarizeForecast(snapshot)

    expect(summary.firstNegativeDate).toBe('2026-04-13')
    expect(summary.lowestBalance).toBe(-200)
    expect(summary.lowestBalanceDate).toBe('2026-04-13')
    expect(summary.totalProjectedIncome).toBe(300)
    expect(summary.totalProjectedObligations).toBe(1400)
    expect(summary.totalProjectedExpenses).toBe(100)
  })
})
