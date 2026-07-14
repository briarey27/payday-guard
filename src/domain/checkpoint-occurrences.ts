import type { CheckpointOccurrenceResolution, FinancialCheckpoint } from '@/domain/types'
import {
  addMonths,
  compareDateKeys,
  parseDateKey,
  resolveMonthlyDate,
  startOfMonth,
  todayKey,
} from '@/shared/lib/date'

export function getNextUnresolvedMonthlyOccurrenceDate(
  checkpoint: FinancialCheckpoint,
  resolutions: CheckpointOccurrenceResolution[],
  today = todayKey(),
) {
  if (checkpoint.recurrence !== 'monthly' || typeof checkpoint.dayOfMonth !== 'number') {
    return null
  }

  const resolvedIds = new Set(resolutions.map((resolution) => resolution.id))
  let month = startOfMonth(today)

  for (let offset = 0; offset < 36; offset += 1) {
    const parsedMonth = parseDateKey(month)
    const date = resolveMonthlyDate(
      parsedMonth.getUTCFullYear(),
      parsedMonth.getUTCMonth() + 1,
      checkpoint.dayOfMonth,
    )

    if (
      compareDateKeys(date, today) >= 0 &&
      !resolvedIds.has(`${checkpoint.id}:${date}`)
    ) {
      return date
    }

    month = addMonths(month, 1)
  }

  return null
}
