import type { FinancialCheckpoint, Settings } from '@/domain/types'
import type { TranslateFn } from '@/shared/i18n/messages'
import {
  formatDateForDisplay,
  todayKey,
} from '@/shared/lib/date'

export function toSettingsDraft(settings: Settings) {
  return {
    activePlanningTargetId: settings.activePlanningTargetId ?? '',
    calculationMode: settings.calculationMode,
    displayName: settings.displayName ?? '',
    forecastHorizonDays: String(settings.forecastHorizonDays),
    includeTodayAsSpendDay: settings.includeTodayAsSpendDay,
    locale: settings.locale,
    lowDailyThreshold: String(settings.lowDailyThreshold),
    missedCheckInGraceDays: String(settings.missedCheckInGraceDays),
    missedCheckInPolicy: settings.missedCheckInPolicy,
    reserveBuffer: String(settings.reserveBuffer),
    roundingMode: settings.roundingMode,
    theme: settings.theme,
  }
}

export type SettingsDraft = ReturnType<typeof toSettingsDraft>

export function readNumber(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function readTextFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.addEventListener('load', () => {
      resolve(typeof reader.result === 'string' ? reader.result : '')
    })
    reader.addEventListener('error', () => {
      reject(reader.error ?? new Error('Unable to read backup file.'))
    })
    reader.readAsText(file)
  })
}

export function getPlanningTargetOptions(checkpoints: FinancialCheckpoint[]) {
  return checkpoints.filter(
    (checkpoint) =>
      checkpoint.status === 'planned' &&
      checkpoint.effect === 'target_reserve',
  )
}

function getCheckpointSortDate(checkpoint: FinancialCheckpoint) {
  return checkpoint.date ?? `9999-12-${String(checkpoint.dayOfMonth ?? 31).padStart(2, '0')}`
}

export function getSortedCheckpoints(checkpoints: FinancialCheckpoint[]) {
  return [...checkpoints].sort((left, right) => (
    getCheckpointSortDate(left).localeCompare(getCheckpointSortDate(right)) || left.title.localeCompare(right.title)
  ))
}

export function getOverdueOutflows(checkpoints: FinancialCheckpoint[]) {
  return checkpoints.filter(
    (checkpoint) =>
      checkpoint.effect === 'outflow' &&
      checkpoint.status === 'planned' &&
      checkpoint.date &&
      checkpoint.date < todayKey(),
  )
}

export function describeCheckpointDate(checkpoint: FinancialCheckpoint, t: TranslateFn, locale?: string) {
  if (checkpoint.recurrence === 'monthly' && checkpoint.dayOfMonth) {
    return t('today.checkpoint.monthlyOnDay', { day: checkpoint.dayOfMonth })
  }

  return checkpoint.date ? formatDateForDisplay(checkpoint.date, locale) : t('common.noDate')
}
