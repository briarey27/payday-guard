import type {
  CheckpointOccurrenceResolution,
  CheckpointEffect,
  CheckpointKind,
  FinancialCheckpoint,
} from '@/domain/types'
import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { getNextUnresolvedMonthlyOccurrenceDate } from '@/domain/checkpoint-occurrences'
import type { TranslateFn } from '@/shared/i18n/messages'
import { compareDateKeys, formatDateForDisplay } from '@/shared/lib/date'

const MIN_MEANINGFUL_PROTECTION_MONTHS = 1

export interface FinancialProtectionSummary {
  amount: number
  runwayMonths: number
}

export interface PlanIssueSummary {
  amount: number
  date: string
  title?: string
}

export function getNextRecurringIncomeDate(
  checkpoints: FinancialCheckpoint[],
  resolutions: CheckpointOccurrenceResolution[],
  today: string,
) {
  return checkpoints
    .filter(
      (checkpoint) =>
        checkpoint.effect === 'inflow' &&
        checkpoint.recurrence === 'monthly' &&
        checkpoint.status !== 'archived',
    )
    .flatMap((checkpoint) => {
      const date = getNextUnresolvedMonthlyOccurrenceDate(checkpoint, resolutions, today)
      return date ? [date] : []
    })
    .sort(compareDateKeys)[0] ?? null
}

export function getFinancialProtectionSummary(
  snapshot: Pick<CalculationSnapshot, 'minProjectedSurplus' | 'recurringMonthly'>,
): FinancialProtectionSummary | null {
  const amount = Math.max(0, snapshot.minProjectedSurplus)
  const monthlyOutflows = snapshot.recurringMonthly.outflowTotal

  if (amount <= 0 || monthlyOutflows <= 0) {
    return null
  }

  const unroundedRunwayMonths = amount / monthlyOutflows

  if (unroundedRunwayMonths < MIN_MEANINGFUL_PROTECTION_MONTHS) {
    return null
  }

  return {
    amount,
    runwayMonths: Math.floor((unroundedRunwayMonths + Number.EPSILON) * 10) / 10,
  }
}

export function getPlanIssueSummary(
  snapshot: Pick<
    CalculationSnapshot,
    'activeTargetReserve' | 'firstRiskyDate' | 'forecast' | 'riskLevel'
  > | null,
  checkpoints: FinancialCheckpoint[],
): PlanIssueSummary | null {
  if (!snapshot || snapshot.riskLevel !== 'danger' || !snapshot.firstRiskyDate) {
    return null
  }

  const issueDay = snapshot.forecast.find((day) => day.date === snapshot.firstRiskyDate)
  const amount = issueDay ? Math.max(0, -issueDay.projectedSurplus) : 0

  if (!issueDay || amount <= 0) {
    return null
  }

  const checkpoint = issueDay.checkpointIds
    .map((checkpointId) => checkpoints.find((item) => item.id === checkpointId))
    .find((item) => item?.effect === 'outflow')
  const activeTarget = snapshot.activeTargetReserve
  const title = checkpoint?.title ?? (
    activeTarget && compareDateKeys(issueDay.date, activeTarget.date) >= 0
      ? activeTarget.title
      : undefined
  )

  return {
    amount,
    date: issueDay.date,
    title,
  }
}

export function readNumber(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function getCheckpointKind(effect: CheckpointEffect): CheckpointKind {
  if (effect === 'inflow') {
    return 'income'
  }

  if (effect === 'target_reserve') {
    return 'saving_goal'
  }

  return 'bill'
}

export function describeCheckpointDate(checkpoint: FinancialCheckpoint, t: TranslateFn, locale?: string) {
  if (checkpoint.recurrence === 'monthly' && checkpoint.dayOfMonth) {
    return t('today.checkpoint.monthlyOnDay', { day: checkpoint.dayOfMonth })
  }

  return checkpoint.date ? formatDateForDisplay(checkpoint.date, locale) : t('common.noDate')
}

export function getNextCheckpointOccurrenceDate(
  checkpoint: FinancialCheckpoint,
  resolutions: CheckpointOccurrenceResolution[],
  today: string,
) {
  if (checkpoint.recurrence === 'monthly') {
    return getNextUnresolvedMonthlyOccurrenceDate(checkpoint, resolutions, today)
  }

  if (checkpoint.date && compareDateKeys(checkpoint.date, today) >= 0) {
    return checkpoint.date
  }

  return null
}

export function getUpcomingPlannedCheckpoints(
  checkpoints: FinancialCheckpoint[],
  resolutions: CheckpointOccurrenceResolution[],
  today: string,
  limit = 6,
) {
  return checkpoints
    .map((checkpoint) => ({
      checkpoint,
      occurrenceDate: getNextCheckpointOccurrenceDate(checkpoint, resolutions, today),
    }))
    .filter((item) => item.checkpoint.status === 'planned' && item.occurrenceDate)
    .sort((left, right) => (
      left.occurrenceDate!.localeCompare(right.occurrenceDate!) ||
      left.checkpoint.title.localeCompare(right.checkpoint.title)
    ))
    .slice(0, limit)
    .map((item) => item.checkpoint)
}
