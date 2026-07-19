import type {
  CheckpointOccurrenceResolution,
  FinancialCheckpoint,
  ISODateString,
} from '@/domain/types'
import {
  addMonths,
  compareDateKeys,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from '@/shared/lib/date'

function diffInCalendarMonths(later: ISODateString, earlier: ISODateString) {
  const laterDate = parseDateKey(later)
  const earlierDate = parseDateKey(earlier)

  return (
    (laterDate.getUTCFullYear() - earlierDate.getUTCFullYear()) * 12 +
    laterDate.getUTCMonth() -
    earlierDate.getUTCMonth()
  )
}

export interface GoalContributionProgress {
  initialSavedAmount: number
  contributedAmount: number
  savedAmount: number
  remainingAmount: number
  progressPercent: number
}

export interface GoalContributionRequirement extends GoalContributionProgress {
  period: ISODateString
  periodCount: number
  amount: number
  status: 'planned' | 'completed' | 'skipped' | 'complete' | 'overdue'
  resolution: CheckpointOccurrenceResolution | null
}

export function isSavingsGoal(checkpoint: FinancialCheckpoint) {
  return checkpoint.kind === 'saving_goal' && checkpoint.effect === 'target_reserve'
}

export function isGoalContributionResolution(resolution: CheckpointOccurrenceResolution) {
  return resolution.resolutionKind === 'goal_contribution'
}

export function getGoalContributionResolutionId(goalId: string, period: ISODateString) {
  return `${goalId}:goal:${startOfMonth(period)}`
}

export function getGoalContributionProgress(
  goal: FinancialCheckpoint,
  resolutions: CheckpointOccurrenceResolution[],
): GoalContributionProgress {
  const initialSavedAmount = Math.max(0, goal.goal?.initialSavedAmount ?? 0)
  const contributedAmount = resolutions
    .filter(
      (resolution) =>
        resolution.checkpointId === goal.id &&
        isGoalContributionResolution(resolution) &&
        resolution.status === 'completed',
    )
    .reduce((total, resolution) => total + Math.max(0, resolution.amount ?? 0), 0)
  const savedAmount = Math.min(goal.amount, initialSavedAmount + contributedAmount)
  const remainingAmount = Math.max(0, Math.round((goal.amount - savedAmount) * 100) / 100)
  const progressPercent = goal.amount > 0
    ? Math.min(100, Math.round((savedAmount / goal.amount) * 1000) / 10)
    : 100

  return {
    initialSavedAmount,
    contributedAmount,
    savedAmount,
    remainingAmount,
    progressPercent,
  }
}

function roundUpToCents(value: number) {
  return Math.ceil(value * 100 - 1e-9) / 100
}

export function getGoalContributionRequirement(
  goal: FinancialCheckpoint,
  resolutions: CheckpointOccurrenceResolution[],
  today: ISODateString,
): GoalContributionRequirement {
  const safeToday = toDateKey(today)
  const period = startOfMonth(safeToday)
  const progress = getGoalContributionProgress(goal, resolutions)
  const resolution = resolutions.find(
    (item) =>
      item.id === getGoalContributionResolutionId(goal.id, period) &&
      isGoalContributionResolution(item),
  ) ?? null

  if (progress.remainingAmount <= 0) {
    return {
      ...progress,
      period,
      periodCount: 0,
      amount: 0,
      status: 'complete',
      resolution,
    }
  }

  const targetDate = goal.date ? toDateKey(goal.date) : safeToday

  if (compareDateKeys(targetDate, safeToday) < 0) {
    return {
      ...progress,
      period,
      periodCount: 0,
      amount: progress.remainingAmount,
      status: 'overdue',
      resolution,
    }
  }

  if (resolution) {
    const nextPeriod = addMonths(period, 1)
    const remainingPeriodCount = Math.max(0, diffInCalendarMonths(startOfMonth(targetDate), nextPeriod) + 1)

    return {
      ...progress,
      period,
      periodCount: remainingPeriodCount,
      amount: resolution.amount ?? 0,
      status: resolution.status,
      resolution,
    }
  }

  const periodCount = Math.max(1, diffInCalendarMonths(startOfMonth(targetDate), period) + 1)

  return {
    ...progress,
    period,
    periodCount,
    amount: roundUpToCents(progress.remainingAmount / periodCount),
    status: 'planned',
    resolution: null,
  }
}
