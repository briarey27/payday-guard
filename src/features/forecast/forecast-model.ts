import type { CalculationSnapshot, ForecastDay } from '@/domain/engine/calculation-engine'

export interface ForecastDayView extends ForecastDay {
  netChange: number
  tone: 'safe' | 'warning' | 'danger'
}

export interface ForecastSummary {
  firstNegativeDate: string | null
  lowestBalance: number
  lowestBalanceDate: string
  totalProjectedIncome: number
  totalProjectedObligations: number
  totalProjectedExpenses: number
}

function getDayTone(day: ForecastDayView): ForecastDayView['tone'] {
  if (day.endingBalance < 0) {
    return 'danger'
  }

  if (day.netChange < 0) {
    return 'warning'
  }

  return 'safe'
}

export function buildForecastTimeline(snapshot: CalculationSnapshot, limit = snapshot.forecast.length): ForecastDayView[] {
  return snapshot.forecast.slice(0, limit).map((day) => {
    const netChange = day.incomesTotal - day.obligationsTotal - day.expensesTotal
    const withNetChange = {
      ...day,
      netChange,
      tone: 'safe' as const,
    }

    return {
      ...withNetChange,
      tone: getDayTone(withNetChange),
    }
  })
}

export function summarizeForecast(snapshot: CalculationSnapshot): ForecastSummary {
  const [firstDay, ...restDays] = snapshot.forecast
  const lowestDay = restDays.reduce(
    (lowest, day) => (day.endingBalance < lowest.endingBalance ? day : lowest),
    firstDay,
  )

  return {
    firstNegativeDate: snapshot.firstNegativeDate,
    lowestBalance: lowestDay.endingBalance,
    lowestBalanceDate: lowestDay.date,
    totalProjectedIncome: snapshot.forecast.reduce((sum, day) => sum + day.incomesTotal, 0),
    totalProjectedObligations: snapshot.forecast.reduce((sum, day) => sum + day.obligationsTotal, 0),
    totalProjectedExpenses: snapshot.forecast.reduce((sum, day) => sum + day.expensesTotal, 0),
  }
}
