import type {
  CheckpointEffect,
  CheckpointKind,
  CheckpointPriority,
  FinancialCheckpoint,
} from '@/domain/types'
import type { TranslateFn } from '@/shared/i18n/messages'
import { formatDateForDisplay, parseDateKey } from '@/shared/lib/date'

export function readNumber(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function getDayOfMonth(date: string) {
  return parseDateKey(date).getUTCDate()
}

export function getCheckpointKind(effect: CheckpointEffect, priority: CheckpointPriority): CheckpointKind {
  if (effect === 'inflow') {
    return 'income'
  }

  if (effect === 'target_reserve') {
    return 'saving_goal'
  }

  return priority === 'critical' ? 'mandatory_payment' : 'bill'
}

export function describeCheckpointDate(checkpoint: FinancialCheckpoint, t: TranslateFn, locale?: string) {
  if (checkpoint.recurrence === 'monthly' && checkpoint.dayOfMonth) {
    return t('today.checkpoint.monthlyOnDay', { day: checkpoint.dayOfMonth })
  }

  return checkpoint.date ? formatDateForDisplay(checkpoint.date, locale) : t('common.noDate')
}

function getCheckpointSortDate(checkpoint: FinancialCheckpoint) {
  return checkpoint.date ?? `9999-12-${String(checkpoint.dayOfMonth ?? 31).padStart(2, '0')}`
}

export function getUpcomingPlannedCheckpoints(checkpoints: FinancialCheckpoint[], limit = 6) {
  return [...checkpoints]
    .filter((checkpoint) => checkpoint.status === 'planned')
    .sort((left, right) => getCheckpointSortDate(left).localeCompare(getCheckpointSortDate(right)))
    .slice(0, limit)
}
