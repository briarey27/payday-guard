import type { DailyForecastItem } from '@/domain/engine/calculation-engine'

type ForecastVisibilityItem = Pick<
  DailyForecastItem,
  'checkpointIds' | 'inflowsTotal' | 'isRisky' | 'optionalExpensesTotal' | 'outflowsTotal'
>

function hasFinancialEvent(day: ForecastVisibilityItem) {
  return (
    day.checkpointIds.length > 0 ||
    day.inflowsTotal > 0 ||
    day.outflowsTotal > 0 ||
    day.optionalExpensesTotal > 0
  )
}

export function getVisibleForecastDays<T extends ForecastVisibilityItem>(forecast: T[]) {
  return forecast.filter((day, index) => {
    if (index === 0) {
      return true
    }

    const previousDay = forecast[index - 1]

    return hasFinancialEvent(day) || previousDay?.isRisky !== day.isRisky
  })
}
