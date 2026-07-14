import { describe, expect, it } from 'vitest'

import { getVisibleForecastDays } from '@/features/forecast/lib/forecast-screen-model'

function makeDay(
  date: string,
  overrides: Partial<{
    checkpointIds: string[]
    inflowsTotal: number
    isRisky: boolean
    optionalExpensesTotal: number
    outflowsTotal: number
  }> = {},
) {
  return {
    date,
    checkpointIds: overrides.checkpointIds ?? [],
    inflowsTotal: overrides.inflowsTotal ?? 0,
    isRisky: overrides.isRisky ?? false,
    optionalExpensesTotal: overrides.optionalExpensesTotal ?? 0,
    outflowsTotal: overrides.outflowsTotal ?? 0,
  }
}

describe('forecast screen model', () => {
  it('keeps the baseline, financial events, and risk transitions', () => {
    const visibleDays = getVisibleForecastDays([
      makeDay('2026-07-12'),
      makeDay('2026-07-13'),
      makeDay('2026-07-14', { isRisky: true }),
      makeDay('2026-07-15', { isRisky: true }),
      makeDay('2026-07-20', {
        checkpointIds: ['salary'],
        inflowsTotal: 120_000,
      }),
      makeDay('2026-07-21'),
      makeDay('2026-08-15', {
        checkpointIds: ['rent'],
        isRisky: true,
        outflowsTotal: 95_000,
      }),
    ])

    expect(visibleDays.map((day) => day.date)).toEqual([
      '2026-07-12',
      '2026-07-14',
      '2026-07-20',
      '2026-08-15',
    ])
  })

  it('keeps an exact optional expense even without a checkpoint id', () => {
    const visibleDays = getVisibleForecastDays([
      makeDay('2026-07-12'),
      makeDay('2026-07-13', { optionalExpensesTotal: 500 }),
    ])

    expect(visibleDays.map((day) => day.date)).toEqual(['2026-07-12', '2026-07-13'])
  })
})
