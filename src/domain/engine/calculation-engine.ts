import { DEFAULT_SETTINGS } from '@/domain/constants'
import {
  getDailyCheckInId,
  getDailyCheckInSpendAmount,
  normalizeDailyCheckIns,
} from '@/domain/daily-check-ins'
import {
  getGoalContributionRequirement,
  isGoalContributionResolution,
  isSavingsGoal,
} from '@/domain/goal-contributions'
import {
  getDetailedDayExpenseSummaryAfterCorrection,
  getExpenseBusinessDate,
  isExpenseAfterBalanceCorrection,
} from '@/domain/expenses'
import type {
  BalanceConfidence,
  BalanceCorrection,
  CashMovement,
  CheckpointOccurrenceResolution,
  DailyCheckIn,
  FinancialCheckpoint,
  ISODateString,
  ISODateTimeString,
  OptionalExpense,
  RiskLevel,
  RoundingMode,
  Settings,
} from '@/domain/types'
import {
  addDays,
  addMonths,
  compareDateKeys,
  diffInCalendarDays,
  getDaysInMonth,
  listDateRange,
  parseDateKey,
  resolveMonthlyDate,
  startOfMonth,
  toDateKey,
} from '@/shared/lib/date'

export const ENGINE_ASSUMPTIONS = [
  'The latest balance correction is the calculation anchor.',
  'Check-ins before the latest correction local date never affect the post-anchor estimate.',
  'Same-day correction and check-in ordering is determined by DailyCheckIn.recordedAt.',
  'MVP plans contributions only for the savings goal referenced by settings.activePlanningTargetId.',
  'Savings contributions are scheduled only after mandatory payments remain covered.',
  'Overdue planned outflows stay protected and force riskLevel = danger until resolved.',
  'Completed cash movements after the latest correction immediately affect the balance estimate.',
  'Completed one-time checkpoints apply at their explicit resolution timestamp.',
  'One-time inflows improve liquidity but never raise the recurring daily baseline.',
  'Overspend and one-time outflows are recovered only until the next recurring inflow.',
] as const

export interface FinancialPlanInput {
  today: ISODateString
  checkpoints: FinancialCheckpoint[]
  checkpointOccurrenceResolutions?: CheckpointOccurrenceResolution[]
  balanceCorrections: BalanceCorrection[]
  dailyCheckIns: DailyCheckIn[]
  cashMovements?: CashMovement[]
  optionalExpenses: OptionalExpense[]
  settings?: Settings
}

export type GoalContributionDifficulty = 'feasible' | 'hard' | 'unfunded'

export interface ActiveGoalContributionPlan {
  goalId: string
  title: string
  targetAmount: number
  targetDate: ISODateString
  savedAmount: number
  remainingAmount: number
  progressPercent: number
  period: ISODateString
  periodCount: number
  contributionAmount: number
  contributionDate: ISODateString | null
  status: 'planned' | 'completed' | 'skipped' | 'complete' | 'overdue'
  difficulty: GoalContributionDifficulty
}

export type FinancialSnapshotInput = FinancialPlanInput

export interface CheckpointOccurrence {
  id: string
  checkpointId: string
  title: string
  kind: FinancialCheckpoint['kind']
  effect: FinancialCheckpoint['effect']
  amount: number
  date: ISODateString
  status: FinancialCheckpoint['status']
  resolvedAt?: string
  source: FinancialCheckpoint
}

export interface BalanceEstimate {
  amount: number
  anchor: BalanceCorrection | null
  confidence: BalanceConfidence
  missedCheckInDates: ISODateString[]
  shouldAskForBalanceCorrection: boolean
  setupIncomplete: boolean
}

export interface PlanningWindow {
  mode: 'survival' | 'goal' | 'fallback'
  startDate: ISODateString
  endDate: ISODateString
  daysUntilEnd: number
  activeTargetId?: string
  boundaryCheckpointId?: string
  nextInflowDate: ISODateString | null
}

export interface SafeDailyLimitResult {
  amount: number
  divisor: number
}

interface DailyLimitCap {
  kind: 'prefix' | 'recurring' | 'active_target' | 'recovery'
  amount: number
  divisor: number
}

export interface DailyForecastItem {
  date: ISODateString
  startingBalance: number
  inflowsTotal: number
  outflowsTotal: number
  optionalExpensesTotal: number
  targetReserveRequired: number
  overdueProtectedTotal: number
  discretionarySpend: number
  endingBalance: number
  availableSurplus: number
  projectedSurplus: number
  checkpointIds: string[]
  isRisky: boolean
}

export interface RiskState {
  riskLevel: RiskLevel
  warningReasons: string[]
  dangerReasons: string[]
  firstNegativeDate: ISODateString | null
  firstRiskyDate: ISODateString | null
}

export interface RecurringMonthlySummary {
  incomeTotal: number
  outflowTotal: number
  targetReserveTotal: number
  net: number
  shortfall: number
}

export interface CalculationSnapshot {
  today: ISODateString
  setupIncomplete: boolean
  currentBalance: number
  balanceConfidence: BalanceConfidence
  missedCheckInDates: ISODateString[]
  shouldAskForBalanceCorrection: boolean
  planningWindow: PlanningWindow
  activeTargetReserve: CheckpointOccurrence | null
  activeGoalContribution?: ActiveGoalContributionPlan | null
  overduePlannedOutflows: CheckpointOccurrence[]
  protectedAmount: number
  dailySafeLimit: number
  dailySafeToSpend: number
  divisor: number
  riskLevel: RiskLevel
  warningReasons: string[]
  dangerReasons: string[]
  firstNegativeDate: ISODateString | null
  firstRiskyDate: ISODateString | null
  minProjectedSurplus: number
  recurringMonthly: RecurringMonthlySummary
  forecast: DailyForecastItem[]
}

export interface DailyCheckInInput {
  date: ISODateString
  status: DailyCheckIn['status']
  dailyLimitSnapshot: number
  deltaAmount?: number
  note?: string
  recordedAt?: ISODateTimeString
}

export interface DailyCheckInResult {
  checkIn: DailyCheckIn
  estimatedSpendAmount: number
}

export interface AffordabilityInput {
  amount: number
  date?: ISODateString
  note?: string
  categoryId?: string
}

export interface AffordabilityResult {
  amount: number
  date: ISODateString
  isTechnicallyAffordable: boolean
  isPracticallyDangerous: boolean
  dailyLimitBeforePurchase: number
  dailyLimitAfterPurchase: number
  minProjectedSurplusAfterPurchase: number
  firstNegativeDate?: ISODateString
  affectedCheckpointId?: string
  message: string
  snapshot: CalculationSnapshot
}

function sumAmounts<T>(items: T[], getAmount: (item: T) => number) {
  return items.reduce((total, item) => total + getAmount(item), 0)
}

function getSettings(settings: Settings | undefined): Settings {
  return { ...DEFAULT_SETTINGS, ...settings }
}

function sortByDate<T>(items: T[], getDate: (item: T) => ISODateString) {
  return [...items].sort((left, right) => compareDateKeys(getDate(left), getDate(right)))
}

function sortByTimestamp<T>(items: T[], getTimestamp: (item: T) => ISODateTimeString) {
  return [...items].sort(
    (left, right) => new Date(getTimestamp(left)).getTime() - new Date(getTimestamp(right)).getTime(),
  )
}

function roundDailyAmount(value: number, roundingMode: RoundingMode) {
  const scaled = value * 100

  if (roundingMode === 'nearest') {
    const rounded = Math.round(scaled) / 100
    return rounded <= value ? rounded : Math.floor(scaled + 1e-9) / 100
  }

  return Math.floor(scaled + 1e-9) / 100
}

function isAfterTimestamp(timestamp: ISODateTimeString, anchorTimestamp: ISODateTimeString) {
  return new Date(timestamp).getTime() > new Date(anchorTimestamp).getTime()
}

function getLastCorrection(corrections: BalanceCorrection[]) {
  return sortByTimestamp(corrections, (correction) => correction.dateTime).at(-1) ?? null
}

function getReferenceStartDate(createdAt: string | undefined, fallbackDate: ISODateString) {
  return createdAt ? toDateKey(createdAt) : toDateKey(fallbackDate)
}

function maxDateKey(dates: ISODateString[]) {
  return dates.reduce((latest, date) => (compareDateKeys(date, latest) > 0 ? date : latest))
}

function getMonthEnd(date: ISODateString) {
  return addDays(addMonths(startOfMonth(date), 1), -1)
}

function getNextMonthlyDateOnOrAfter(dayOfMonth: number, today: ISODateString) {
  const parsedToday = parseDateKey(today)
  const thisMonthDate = resolveMonthlyDate(
    parsedToday.getUTCFullYear(),
    parsedToday.getUTCMonth() + 1,
    dayOfMonth,
  )

  if (compareDateKeys(thisMonthDate, today) >= 0) {
    return thisMonthDate
  }

  const nextMonth = parseDateKey(addMonths(startOfMonth(today), 1))
  return resolveMonthlyDate(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth() + 1, dayOfMonth)
}

function getSelectedPlanningCheckpointDate(input: FinancialPlanInput) {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)

  if (!settings.activePlanningTargetId) {
    return null
  }

  const checkpoint = input.checkpoints.find(
    (item) =>
      item.id === settings.activePlanningTargetId &&
      item.status === 'planned',
  )

  if (!checkpoint) {
    return null
  }

  if (checkpoint.recurrence === 'monthly' && typeof checkpoint.dayOfMonth === 'number') {
    return getNextMonthlyDateOnOrAfter(checkpoint.dayOfMonth, today)
  }

  return checkpoint.date ? toDateKey(checkpoint.date) : null
}

function getCalculationHorizonEnd(input: FinancialPlanInput) {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const selectedCheckpointDate = getSelectedPlanningCheckpointDate(input)
  const optionalExpenseDates = input.optionalExpenses.map(getExpenseBusinessDate)
  const horizonDates = [
    addDays(today, settings.forecastHorizonDays),
    getMonthEnd(today),
    selectedCheckpointDate ?? today,
    ...optionalExpenseDates,
  ]

  return maxDateKey(horizonDates)
}

function getCalculationHorizonDays(input: FinancialPlanInput) {
  const today = toDateKey(input.today)
  return Math.max(0, diffInCalendarDays(getCalculationHorizonEnd(input), today))
}

function getMonthlyOccurrences(
  dayOfMonth: number,
  rangeStart: ISODateString,
  rangeEnd: ISODateString,
  createdAt: string,
) {
  const safeRangeStart = toDateKey(rangeStart)
  const safeRangeEnd = toDateKey(rangeEnd)
  const activationDate = getReferenceStartDate(createdAt, safeRangeStart)
  const effectiveStart = compareDateKeys(activationDate, safeRangeStart) > 0 ? activationDate : safeRangeStart
  const occurrences: ISODateString[] = []

  let cursorMonth = startOfMonth(effectiveStart)
  const endMonth = startOfMonth(safeRangeEnd)

  while (compareDateKeys(cursorMonth, endMonth) <= 0) {
    const cursorDate = parseDateKey(cursorMonth)
    const occurrenceDate = resolveMonthlyDate(
      cursorDate.getUTCFullYear(),
      cursorDate.getUTCMonth() + 1,
      dayOfMonth,
    )

    if (
      compareDateKeys(occurrenceDate, effectiveStart) >= 0 &&
      compareDateKeys(occurrenceDate, safeRangeEnd) <= 0
    ) {
      occurrences.push(occurrenceDate)
    }

    cursorMonth = addMonths(cursorMonth, 1)
  }

  return occurrences
}

export function buildCheckpointOccurrences(
  input: FinancialPlanInput,
  horizonDays = getCalculationHorizonDays(input),
): CheckpointOccurrence[] {
  const today = toDateKey(input.today)
  const forecastEnd = addDays(today, horizonDays)
  const selectedCheckpointDate = getSelectedPlanningCheckpointDate(input)
  const defaultRangeStart = addDays(today, -horizonDays)
  const rangeStart =
    selectedCheckpointDate && compareDateKeys(selectedCheckpointDate, defaultRangeStart) < 0
      ? selectedCheckpointDate
      : defaultRangeStart
  const occurrences: CheckpointOccurrence[] = []
  const occurrenceResolutions = new Map(
    (input.checkpointOccurrenceResolutions ?? []).map((resolution) => [resolution.id, resolution]),
  )

  for (const checkpoint of input.checkpoints) {
    if (
      checkpoint.status === 'archived' ||
      (checkpoint.recurrence === 'none' && checkpoint.status === 'skipped')
    ) {
      continue
    }

    const dates =
      checkpoint.recurrence === 'monthly' && typeof checkpoint.dayOfMonth === 'number'
        ? getMonthlyOccurrences(checkpoint.dayOfMonth, rangeStart, forecastEnd, checkpoint.createdAt)
        : checkpoint.date
          ? [toDateKey(checkpoint.date)]
          : []

    for (const date of dates) {
      if (compareDateKeys(date, rangeStart) < 0 || compareDateKeys(date, forecastEnd) > 0) {
        continue
      }

      const id = `${checkpoint.id}:${date}`
      const resolution = occurrenceResolutions.get(id)
      const status = checkpoint.recurrence === 'monthly'
        ? resolution?.status ?? 'planned'
        : checkpoint.status

      occurrences.push({
        id,
        checkpointId: checkpoint.id,
        title: checkpoint.title,
        kind: checkpoint.kind,
        effect: checkpoint.effect,
        amount: checkpoint.amount,
        date,
        status,
        resolvedAt: checkpoint.recurrence === 'monthly'
          ? resolution?.resolvedAt
          : status === 'completed'
            ? checkpoint.resolvedAt
            : undefined,
        source: checkpoint,
      })
    }
  }

  return sortByDate(occurrences, (occurrence) => occurrence.date)
}

function isCashMovementAfterAnchor(movement: CashMovement, anchor: BalanceCorrection) {
  const movementDate = toDateKey(movement.dateTime)
  const anchorDate = toDateKey(anchor.dateTime)

  if (compareDateKeys(movementDate, anchorDate) < 0) {
    return false
  }

  if (compareDateKeys(movementDate, anchorDate) > 0) {
    return true
  }

  return isAfterTimestamp(movement.dateTime, anchor.dateTime)
}

function isDailyLimitCashOutflow(movement: CashMovement) {
  return (
    movement.direction === 'outflow' &&
    movement.fundingSource !== 'financial_protection'
  )
}

function isCheckInAfterAnchor(checkIn: DailyCheckIn, anchor: BalanceCorrection) {
  const checkInDate = toDateKey(checkIn.date)
  const anchorDate = toDateKey(anchor.dateTime)

  if (compareDateKeys(checkInDate, anchorDate) < 0) {
    return false
  }

  if (compareDateKeys(checkInDate, anchorDate) > 0) {
    return true
  }

  return isAfterTimestamp(checkIn.recordedAt, anchor.dateTime)
}

function getExactExpenseDates(expenses: Array<{ date?: ISODateString; dateTime: ISODateTimeString }>) {
  return new Set(expenses.map(getExpenseBusinessDate))
}

function getEligibleCheckIns(
  checkIns: DailyCheckIn[],
  exactExpenses: Array<{ date?: ISODateString; dateTime: ISODateTimeString }>,
  anchor: BalanceCorrection,
  today: ISODateString,
) {
  const exactExpenseDates = getExactExpenseDates(exactExpenses)

  return checkIns.filter((checkIn) => {
    const checkInDate = toDateKey(checkIn.date)

    return (
      compareDateKeys(checkInDate, today) <= 0 &&
      isCheckInAfterAnchor(checkIn, anchor) &&
      !exactExpenseDates.has(checkInDate)
    )
  })
}

function getCompletedOccurrencesAfterAnchor(
  occurrences: CheckpointOccurrence[],
  anchor: BalanceCorrection,
  today: ISODateString,
) {
  const anchorDate = toDateKey(anchor.dateTime)

  return occurrences.filter(
    (occurrence) => {
      if (occurrence.status !== 'completed') {
        return false
      }

      if (occurrence.resolvedAt) {
        return (
          compareDateKeys(toDateKey(occurrence.resolvedAt), today) <= 0 &&
          isAfterTimestamp(occurrence.resolvedAt, anchor.dateTime)
        )
      }

      if (compareDateKeys(occurrence.date, today) > 0) {
        return false
      }

      if (compareDateKeys(occurrence.date, anchorDate) < 0) {
        return false
      }

      if (compareDateKeys(occurrence.date, anchorDate) > 0) {
        return true
      }

      return isAfterTimestamp(occurrence.source.updatedAt, anchor.dateTime)
    },
  )
}

function getMissedCheckInDates(
  anchor: BalanceCorrection | null,
  checkIns: DailyCheckIn[],
  exactExpenses: Array<{ dateTime: ISODateTimeString }>,
  today: ISODateString,
) {
  if (!anchor) {
    return []
  }

  const checkedDates = new Set(checkIns.map((checkIn) => toDateKey(checkIn.date)))
  const exactExpenseDates = getExactExpenseDates(exactExpenses)
  const missed: ISODateString[] = []
  let cursor = addDays(toDateKey(anchor.dateTime), 1)
  const yesterday = addDays(today, -1)

  while (compareDateKeys(cursor, yesterday) <= 0) {
    if (!checkedDates.has(cursor) && !exactExpenseDates.has(cursor)) {
      missed.push(cursor)
    }

    cursor = addDays(cursor, 1)
  }

  return missed
}

function getBalanceConfidence(
  anchor: BalanceCorrection | null,
  checkIns: DailyCheckIn[],
  missedCheckInDates: ISODateString[],
  today: ISODateString,
  settings: Settings,
): BalanceConfidence {
  if (!anchor) {
    return 'unknown'
  }

  if (missedCheckInDates.length > settings.missedCheckInGraceDays) {
    return 'stale'
  }

  const latestCheckInDate = sortByDate(checkIns, (checkIn) => checkIn.date).at(-1)?.date
  const latestActivityDate = latestCheckInDate && compareDateKeys(latestCheckInDate, toDateKey(anchor.dateTime)) > 0
    ? latestCheckInDate
    : toDateKey(anchor.dateTime)
  const daysSinceActivity = diffInCalendarDays(today, latestActivityDate)

  if (daysSinceActivity <= 1) {
    return 'fresh'
  }

  if (daysSinceActivity <= settings.missedCheckInGraceDays + 1) {
    return 'acceptable'
  }

  return 'stale'
}

export function getCurrentBalanceEstimate(input: FinancialPlanInput): BalanceEstimate {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const anchor = getLastCorrection(input.balanceCorrections)
  const dailyCheckIns = normalizeDailyCheckIns(input.dailyCheckIns)

  if (!anchor) {
    return {
      amount: 0,
      anchor: null,
      confidence: 'unknown',
      missedCheckInDates: [],
      shouldAskForBalanceCorrection: true,
      setupIncomplete: true,
    }
  }

  const exactExpensesAfterAnchor = input.optionalExpenses.filter(
    (expense) => compareDateKeys(getExpenseBusinessDate(expense), today) <= 0 && isExpenseAfterBalanceCorrection(expense, anchor),
  )
  const cashMovementsAfterAnchor = (input.cashMovements ?? []).filter(
    (movement) => compareDateKeys(toDateKey(movement.dateTime), today) <= 0 && isCashMovementAfterAnchor(movement, anchor),
  )
  const cashInflowsAfterAnchor = cashMovementsAfterAnchor.filter((movement) => movement.direction === 'inflow')
  const cashOutflowsAfterAnchor = cashMovementsAfterAnchor.filter((movement) => movement.direction === 'outflow')
  const dailyLimitCashOutflowsAfterAnchor = cashMovementsAfterAnchor.filter(isDailyLimitCashOutflow)
  const exactOutflowsAfterAnchor = [...exactExpensesAfterAnchor, ...dailyLimitCashOutflowsAfterAnchor]
  const eligibleCheckIns = getEligibleCheckIns(
    dailyCheckIns,
    exactOutflowsAfterAnchor,
    anchor,
    today,
  )
  const occurrenceHorizon = Math.max(
    settings.forecastHorizonDays,
    diffInCalendarDays(today, toDateKey(anchor.dateTime)) + settings.forecastHorizonDays,
  )
  const occurrences = buildCheckpointOccurrences(input, occurrenceHorizon)
  const completedOccurrences = getCompletedOccurrencesAfterAnchor(occurrences, anchor, today)
  const completedInflows = completedOccurrences.filter((occurrence) => occurrence.effect === 'inflow')
  const completedOutflows = completedOccurrences.filter((occurrence) => occurrence.effect === 'outflow')
  const completedGoalContributions = (input.checkpointOccurrenceResolutions ?? []).filter(
    (resolution) =>
      isGoalContributionResolution(resolution) &&
      resolution.status === 'completed' &&
      resolution.amount !== undefined &&
      compareDateKeys(toDateKey(resolution.resolvedAt), today) <= 0 &&
      isAfterTimestamp(resolution.resolvedAt, anchor.dateTime),
  )
  const missedCheckInDates = getMissedCheckInDates(anchor, dailyCheckIns, exactOutflowsAfterAnchor, today)
  const confidence = getBalanceConfidence(anchor, dailyCheckIns, missedCheckInDates, today, settings)

  const amount =
    anchor.amount +
    sumAmounts(completedInflows, (occurrence) => occurrence.amount) -
    sumAmounts(completedOutflows, (occurrence) => occurrence.amount) -
    sumAmounts(completedGoalContributions, (resolution) => resolution.amount ?? 0) -
    sumAmounts(cashOutflowsAfterAnchor, (movement) => movement.amount) +
    sumAmounts(cashInflowsAfterAnchor, (movement) => movement.amount) -
    sumAmounts(eligibleCheckIns, (checkIn) => checkIn.estimatedSpendAmount) -
    sumAmounts(exactExpensesAfterAnchor, (expense) => expense.amount)

  return {
    amount,
    anchor,
    confidence,
    missedCheckInDates,
    shouldAskForBalanceCorrection:
      confidence === 'unknown' ||
      (confidence === 'stale' && settings.missedCheckInPolicy === 'ask_for_balance_correction'),
    setupIncomplete: false,
  }
}

function getFutureInflowOccurrences(occurrences: CheckpointOccurrence[], today: ISODateString) {
  return occurrences.filter(
    (occurrence) =>
      occurrence.effect === 'inflow' &&
      occurrence.status === 'planned' &&
      compareDateKeys(occurrence.date, today) > 0,
  )
}

function getActiveTargetOccurrence(
  occurrences: CheckpointOccurrence[],
  settings: Settings,
  today: ISODateString,
) {
  if (!settings.activePlanningTargetId) {
    return null
  }

  const activeOccurrences = occurrences.filter(
    (occurrence) =>
      occurrence.checkpointId === settings.activePlanningTargetId &&
      occurrence.effect === 'target_reserve' &&
      !isSavingsGoal(occurrence.source) &&
      occurrence.status === 'planned',
  )

  return (
    activeOccurrences.find((occurrence) => compareDateKeys(occurrence.date, today) >= 0) ??
    sortByDate(activeOccurrences, (occurrence) => occurrence.date).at(-1) ??
    null
  )
}

function getActivePlanningTargetOccurrence(
  occurrences: CheckpointOccurrence[],
  settings: Settings,
  today: ISODateString,
) {
  if (!settings.activePlanningTargetId) {
    return null
  }

  const activeOccurrences = occurrences.filter(
    (occurrence) =>
      occurrence.checkpointId === settings.activePlanningTargetId &&
      occurrence.status === 'planned',
  )

  return (
    activeOccurrences.find((occurrence) => compareDateKeys(occurrence.date, today) >= 0) ??
    sortByDate(activeOccurrences, (occurrence) => occurrence.date).at(-1) ??
    null
  )
}

export function getActivePlanningWindow(input: FinancialPlanInput): PlanningWindow {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const occurrences = buildCheckpointOccurrences(input)
  const activeTarget = getActivePlanningTargetOccurrence(occurrences, settings, today)

  if (activeTarget) {
    const endDate = compareDateKeys(activeTarget.date, today) < 0 ? today : activeTarget.date

    return {
      mode: 'goal',
      startDate: today,
      endDate,
      daysUntilEnd: diffInCalendarDays(endDate, today),
      activeTargetId: activeTarget.checkpointId,
      boundaryCheckpointId: activeTarget.checkpointId,
      nextInflowDate: null,
    }
  }

  const nextInflow = getFutureInflowOccurrences(occurrences, today)[0]

  if (nextInflow) {
    return {
      mode: 'survival',
      startDate: today,
      endDate: nextInflow.date,
      daysUntilEnd: diffInCalendarDays(nextInflow.date, today),
      boundaryCheckpointId: nextInflow.checkpointId,
      nextInflowDate: nextInflow.date,
    }
  }

  const fallbackEnd = addDays(today, settings.forecastHorizonDays)

  return {
    mode: 'fallback',
    startDate: today,
    endDate: fallbackEnd,
    daysUntilEnd: diffInCalendarDays(fallbackEnd, today),
    nextInflowDate: null,
  }
}

function isSpendingDay(date: ISODateString, today: ISODateString, spendingEnd: ISODateString, settings: Settings) {
  if (!settings.includeTodayAsSpendDay && compareDateKeys(date, today) === 0) {
    return false
  }

  return compareDateKeys(date, today) >= 0 && compareDateKeys(date, spendingEnd) <= 0
}

function getSpendDaysCountThroughDate(today: ISODateString, date: ISODateString, settings: Settings) {
  let count = 0

  for (const spendDate of listDateRange(today, date)) {
    if (isSpendingDay(spendDate, today, date, settings)) {
      count += 1
    }
  }

  return Math.max(1, count)
}

function minDateKey(left: ISODateString, right: ISODateString) {
  return compareDateKeys(left, right) <= 0 ? left : right
}

function checkpointToOccurrence(checkpoint: FinancialCheckpoint, date: ISODateString): CheckpointOccurrence {
  return {
    id: `${checkpoint.id}:${date}`,
    checkpointId: checkpoint.id,
    title: checkpoint.title,
    kind: checkpoint.kind,
    effect: checkpoint.effect,
    amount: checkpoint.amount,
    date,
    status: checkpoint.status,
    source: checkpoint,
  }
}

function getOverduePlannedOutflows(input: FinancialPlanInput, today: ISODateString) {
  return sortByDate(
    input.checkpoints
      .filter(
        (checkpoint) =>
          checkpoint.recurrence === 'none' &&
          checkpoint.effect === 'outflow' &&
          checkpoint.status === 'planned' &&
          checkpoint.date &&
          compareDateKeys(toDateKey(checkpoint.date), today) < 0,
      )
      .map((checkpoint) => checkpointToOccurrence(checkpoint, toDateKey(checkpoint.date ?? today))),
    (occurrence) => occurrence.date,
  )
}

function getWindowOutflows(occurrences: CheckpointOccurrence[], today: ISODateString, windowEnd: ISODateString) {
  return occurrences.filter(
    (occurrence) =>
      occurrence.effect === 'outflow' &&
      occurrence.status === 'planned' &&
      compareDateKeys(occurrence.date, today) >= 0 &&
      compareDateKeys(occurrence.date, windowEnd) <= 0,
  )
}

function getWindowInflows(occurrences: CheckpointOccurrence[], today: ISODateString, windowEnd: ISODateString) {
  return occurrences.filter(
    (occurrence) =>
      occurrence.effect === 'inflow' &&
      occurrence.status === 'planned' &&
      compareDateKeys(occurrence.date, today) >= 0 &&
      compareDateKeys(occurrence.date, windowEnd) <= 0,
  )
}

function getActiveSavingsGoal(input: FinancialPlanInput, settings: Settings) {
  if (!settings.activePlanningTargetId) {
    return null
  }

  return input.checkpoints.find(
    (checkpoint) =>
      checkpoint.id === settings.activePlanningTargetId &&
      checkpoint.status === 'planned' &&
      checkpoint.date &&
      isSavingsGoal(checkpoint),
  ) ?? null
}

function getContributionDateChoice(input: {
  today: ISODateString
  targetDate: ISODateString
  amount: number
  balance: BalanceEstimate
  settings: Settings
  occurrences: CheckpointOccurrence[]
  optionalExpenses: OptionalExpense[]
  overdueProtectedTotal: number
}) {
  const periodEnd = minDateKey(getMonthEnd(input.today), input.targetDate)
  const plannedInflows = getWindowInflows(input.occurrences, input.today, periodEnd)
  const plannedOutflows = getWindowOutflows(input.occurrences, input.today, periodEnd)
  const inflowDates = [...new Set(plannedInflows.map((occurrence) => occurrence.date))]
    .sort(compareDateKeys)
  const candidates = inflowDates.length > 0 ? inflowDates : [input.today]
  const inflowLookup = buildLookup(plannedInflows)
  const outflowLookup = buildLookup(plannedOutflows)
  const optionalExpenseLookup = new Map<ISODateString, number>()

  for (const expense of input.optionalExpenses) {
    const date = getExpenseBusinessDate(expense)
    if (compareDateKeys(date, input.today) >= 0 && compareDateKeys(date, periodEnd) <= 0) {
      optionalExpenseLookup.set(date, (optionalExpenseLookup.get(date) ?? 0) + expense.amount)
    }
  }

  let rollingBalance = input.balance.amount
  const baselineByDate = new Map<ISODateString, number>()

  for (const date of listDateRange(input.today, periodEnd)) {
    rollingBalance += sumAmounts(inflowLookup.get(date) ?? [], (occurrence) => occurrence.amount)
    rollingBalance -= sumAmounts(outflowLookup.get(date) ?? [], (occurrence) => occurrence.amount)
    rollingBalance -= optionalExpenseLookup.get(date) ?? 0
    baselineByDate.set(date, rollingBalance)
  }

  const requiredFloor = input.settings.reserveBuffer + input.overdueProtectedTotal + input.amount
  const affordableDate = candidates.find((candidate, index) => {
    const nextIncomeDate = candidates[index + 1] ?? addDays(periodEnd, 1)

    return listDateRange(candidate, periodEnd)
      .filter((date) => compareDateKeys(date, nextIncomeDate) < 0)
      .every((date) => (baselineByDate.get(date) ?? Number.NEGATIVE_INFINITY) >= requiredFloor)
  })

  return {
    date: affordableDate ?? candidates.at(-1) ?? input.today,
    affordable: affordableDate !== undefined,
  }
}

function getActiveGoalContributionPlan(
  input: FinancialPlanInput,
  balance: BalanceEstimate,
  occurrences: CheckpointOccurrence[],
): ActiveGoalContributionPlan | null {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const goal = getActiveSavingsGoal(input, settings)

  if (!goal?.date) {
    return null
  }

  const requirement = getGoalContributionRequirement(
    goal,
    input.checkpointOccurrenceResolutions ?? [],
    today,
  )
  const overdueProtectedTotal = sumAmounts(
    getOverduePlannedOutflows(input, today),
    (occurrence) => occurrence.amount,
  )
  const needsDate = requirement.status === 'planned' || requirement.status === 'overdue'
  const choice = needsDate && requirement.amount > 0
    ? getContributionDateChoice({
        today,
        targetDate: compareDateKeys(goal.date, today) < 0 ? today : toDateKey(goal.date),
        amount: requirement.amount,
        balance,
        settings,
        occurrences,
        optionalExpenses: input.optionalExpenses,
        overdueProtectedTotal,
      })
    : null

  return {
    goalId: goal.id,
    title: goal.title,
    targetAmount: goal.amount,
    targetDate: toDateKey(goal.date),
    savedAmount: requirement.savedAmount,
    remainingAmount: requirement.remainingAmount,
    progressPercent: requirement.progressPercent,
    period: requirement.period,
    periodCount: requirement.periodCount,
    contributionAmount: requirement.amount,
    contributionDate: choice?.date ?? requirement.resolution?.plannedDate ?? null,
    status: requirement.status,
    difficulty: choice && !choice.affordable ? 'unfunded' : 'feasible',
  }
}

function goalContributionToOccurrence(
  plan: ActiveGoalContributionPlan | null,
  goal: FinancialCheckpoint | null,
): CheckpointOccurrence | null {
  if (
    !plan ||
    !goal ||
    !plan.contributionDate ||
    plan.contributionAmount <= 0 ||
    (plan.status !== 'planned' && plan.status !== 'overdue')
  ) {
    return null
  }

  return {
    id: `${goal.id}:goal-contribution:${plan.period}`,
    checkpointId: goal.id,
    title: goal.title,
    kind: 'saving_goal',
    effect: 'outflow',
    amount: plan.contributionAmount,
    date: plan.contributionDate,
    status: 'planned',
    source: goal,
  }
}

function getActiveTargetRequirement(
  activeTarget: CheckpointOccurrence | null,
  date: ISODateString,
  today: ISODateString,
) {
  if (!activeTarget) {
    return 0
  }

  const targetDate = compareDateKeys(activeTarget.date, today) < 0 ? today : activeTarget.date
  return compareDateKeys(date, targetDate) >= 0 ? activeTarget.amount : 0
}

function buildLookup(occurrences: CheckpointOccurrence[]) {
  const lookup = new Map<ISODateString, CheckpointOccurrence[]>()

  for (const occurrence of occurrences) {
    const existing = lookup.get(occurrence.date) ?? []
    existing.push(occurrence)
    lookup.set(occurrence.date, existing)
  }

  return lookup
}

function simulateDailyLimit(input: {
  today: ISODateString
  windowEnd: ISODateString
  settings: Settings
  startingBalance: number
  candidateDailyLimit: number
  activeTarget: CheckpointOccurrence | null
  overdueProtectedTotal: number
  inflows: CheckpointOccurrence[]
  outflows: CheckpointOccurrence[]
  optionalExpenses: OptionalExpense[]
  horizonEnd?: ISODateString
}): DailyForecastItem[] {
  const inflowLookup = buildLookup(input.inflows)
  const outflowLookup = buildLookup(input.outflows)
  const optionalExpenseLookup = new Map<ISODateString, number>()

  for (const expense of input.optionalExpenses) {
    const expenseDate = getExpenseBusinessDate(expense)
    optionalExpenseLookup.set(expenseDate, (optionalExpenseLookup.get(expenseDate) ?? 0) + expense.amount)
  }

  const forecastEnd = input.horizonEnd ?? input.windowEnd
  let rollingBalance = input.startingBalance

  return listDateRange(input.today, forecastEnd).map((date) => {
    const startingBalance = rollingBalance
    const inflows = inflowLookup.get(date) ?? []
    const outflows = outflowLookup.get(date) ?? []
    const inflowsTotal = sumAmounts(inflows, (occurrence) => occurrence.amount)
    const outflowsTotal = sumAmounts(outflows, (occurrence) => occurrence.amount)
    const optionalExpensesTotal = optionalExpenseLookup.get(date) ?? 0
    const targetReserveRequired = getActiveTargetRequirement(input.activeTarget, date, input.today)
    const discretionarySpend = isSpendingDay(date, input.today, input.windowEnd, input.settings)
      ? input.candidateDailyLimit
      : 0
    const endingBalance = startingBalance + inflowsTotal - outflowsTotal - optionalExpensesTotal - discretionarySpend
    const requiredProtected = input.overdueProtectedTotal + targetReserveRequired
    const availableSurplus = endingBalance - requiredProtected
    const projectedSurplus = availableSurplus - input.settings.reserveBuffer

    rollingBalance = endingBalance

    return {
      date,
      startingBalance,
      inflowsTotal,
      outflowsTotal,
      optionalExpensesTotal,
      targetReserveRequired,
      overdueProtectedTotal: input.overdueProtectedTotal,
      discretionarySpend,
      endingBalance,
      availableSurplus,
      projectedSurplus,
      checkpointIds: [...inflows, ...outflows].map((occurrence) => occurrence.checkpointId),
      isRisky: endingBalance < 0 || projectedSurplus < 0,
    }
  })
}

function getMonthlyCheckpoints(input: FinancialPlanInput) {
  return input.checkpoints.filter(
    (checkpoint) =>
      checkpoint.status !== 'archived' &&
      checkpoint.recurrence === 'monthly' &&
      typeof checkpoint.dayOfMonth === 'number',
  )
}

function getRecurringMonthlySummary(
  input: FinancialPlanInput,
  settings: Settings,
  activeGoalContribution: ActiveGoalContributionPlan | null = null,
): RecurringMonthlySummary {
  const monthlyCheckpoints = getMonthlyCheckpoints(input)
  const incomeTotal = sumAmounts(
    monthlyCheckpoints.filter((checkpoint) => checkpoint.effect === 'inflow'),
    (checkpoint) => checkpoint.amount,
  )
  const outflowTotal = sumAmounts(
    monthlyCheckpoints.filter((checkpoint) => checkpoint.effect === 'outflow'),
    (checkpoint) => checkpoint.amount,
  )
  const legacyTargetReserveTotal = sumAmounts(
    monthlyCheckpoints.filter(
      (checkpoint) =>
        checkpoint.id === settings.activePlanningTargetId &&
        checkpoint.effect === 'target_reserve' &&
        checkpoint.status === 'planned',
    ),
    (checkpoint) => checkpoint.amount,
  )
  const targetReserveTotal = legacyTargetReserveTotal + (
    activeGoalContribution &&
    (activeGoalContribution.status === 'planned' || activeGoalContribution.status === 'overdue')
      ? activeGoalContribution.contributionAmount
      : 0
  )
  const net = incomeTotal - outflowTotal - targetReserveTotal

  return {
    incomeTotal,
    outflowTotal,
    targetReserveTotal,
    net,
    shortfall: Math.max(0, Math.round(Math.abs(Math.min(0, net)) * 100) / 100),
  }
}

function getRecurringPeriodCap(
  input: FinancialPlanInput,
  settings: Settings,
  today: ISODateString,
  activeGoalContribution: ActiveGoalContributionPlan | null,
): DailyLimitCap | null {
  const monthlyCheckpoints = getMonthlyCheckpoints(input)
  const monthlyInflows = monthlyCheckpoints.filter((checkpoint) => checkpoint.effect === 'inflow')

  if (monthlyInflows.length === 0) {
    return null
  }

  const parsedToday = parseDateKey(today)
  const daysInMonth = getDaysInMonth(parsedToday.getUTCFullYear(), parsedToday.getUTCMonth() + 1)
  const monthlyNet = getRecurringMonthlySummary(input, settings, activeGoalContribution).net

  return {
    kind: 'recurring',
    amount: monthlyNet / daysInMonth,
    divisor: daysInMonth,
  }
}

function isDateInRange(date: ISODateString, start: ISODateString, end: ISODateString) {
  return compareDateKeys(date, start) >= 0 && compareDateKeys(date, end) <= 0
}

function getRecoveryCap(input: {
  plan: FinancialPlanInput
  today: ISODateString
  occurrences: CheckpointOccurrence[]
  recurringPeriodCap: DailyLimitCap | null
}): DailyLimitCap | null {
  const { plan, today, occurrences, recurringPeriodCap } = input
  const anchor = getLastCorrection(plan.balanceCorrections)

  if (!anchor || !recurringPeriodCap) {
    return null
  }

  const recurringInflows = occurrences.filter(
    (occurrence) =>
      occurrence.source.recurrence === 'monthly' &&
      occurrence.effect === 'inflow' &&
      occurrence.status !== 'skipped',
  )
  const latestRecurringInflow = recurringInflows
    .filter((occurrence) => compareDateKeys(occurrence.date, today) <= 0)
    .at(-1)
  const nextRecurringInflow = recurringInflows.find(
    (occurrence) => compareDateKeys(occurrence.date, today) > 0,
  )

  if (!nextRecurringInflow) {
    return null
  }

  const recurringDailyBaseline = roundDailyAmount(
    recurringPeriodCap.amount,
    getSettings(plan.settings).roundingMode,
  )
  const anchorDate = toDateKey(anchor.dateTime)
  const recoveryStart = latestRecurringInflow &&
    compareDateKeys(latestRecurringInflow.date, anchorDate) > 0
    ? latestRecurringInflow.date
    : anchorDate
  const exactExpenses = plan.optionalExpenses.filter(
    (expense) =>
      isExpenseAfterBalanceCorrection(expense, anchor) &&
      isDateInRange(getExpenseBusinessDate(expense), recoveryStart, today),
  )
  const cashOutflows = (plan.cashMovements ?? []).filter(
    (movement) =>
      isDailyLimitCashOutflow(movement) &&
      isCashMovementAfterAnchor(movement, anchor) &&
      isDateInRange(toDateKey(movement.dateTime), recoveryStart, today),
  )
  const exactOutflows = [...exactExpenses, ...cashOutflows]
  const exactTotalsByDate = new Map<ISODateString, number>()

  for (const outflow of exactOutflows) {
    const date = getExpenseBusinessDate(outflow)
    exactTotalsByDate.set(date, (exactTotalsByDate.get(date) ?? 0) + outflow.amount)
  }

  const eligibleCheckIns = getEligibleCheckIns(
    normalizeDailyCheckIns(plan.dailyCheckIns),
    exactOutflows,
    anchor,
    today,
  ).filter((checkIn) => compareDateKeys(toDateKey(checkIn.date), recoveryStart) >= 0)
  const recordedSpendVariance =
    [...exactTotalsByDate.values()].reduce(
      (total, amount) => total + amount - recurringDailyBaseline,
      0,
    ) +
    sumAmounts(
      eligibleCheckIns,
      (checkIn) => checkIn.estimatedSpendAmount - recurringDailyBaseline,
    )
  const completedOneTimeOutflows = getCompletedOccurrencesAfterAnchor(
    occurrences,
    anchor,
    today,
  ).filter((occurrence) => {
    const effectiveDate = toDateKey(occurrence.resolvedAt ?? occurrence.date)
    return (
      occurrence.source.recurrence === 'none' &&
      occurrence.effect === 'outflow' &&
      compareDateKeys(effectiveDate, recoveryStart) >= 0
    )
  })
  const plannedOneTimeOutflows = plan.checkpoints.filter(
    (checkpoint) =>
      checkpoint.recurrence === 'none' &&
      checkpoint.effect === 'outflow' &&
      checkpoint.status === 'planned' &&
      checkpoint.date &&
      compareDateKeys(toDateKey(checkpoint.date), today) >= 0 &&
      compareDateKeys(toDateKey(checkpoint.date), nextRecurringInflow.date) < 0,
  )
  const futureExactOutflows = plan.optionalExpenses.filter(
    (expense) => {
      const date = getExpenseBusinessDate(expense)
      return (
        compareDateKeys(date, today) > 0 &&
        compareDateKeys(date, nextRecurringInflow.date) < 0
      )
    },
  )
  const carriedOverspend = Math.max(
    0,
    recordedSpendVariance +
      sumAmounts(completedOneTimeOutflows, (occurrence) => occurrence.amount) +
      sumAmounts(plannedOneTimeOutflows, (checkpoint) => checkpoint.amount) +
      sumAmounts(futureExactOutflows, (expense) => expense.amount),
  )

  if (carriedOverspend === 0) {
    return null
  }

  const remainingDays = Math.max(
    1,
    diffInCalendarDays(nextRecurringInflow.date, today) - 1,
  )

  return {
    kind: 'recovery',
    amount: recurringDailyBaseline - carriedOverspend / remainingDays,
    divisor: remainingDays,
  }
}

function getFutureOptionalExpenses(
  input: FinancialPlanInput,
  today: ISODateString,
  horizonEnd: ISODateString,
) {
  return input.optionalExpenses.filter(
    (expense) =>
      compareDateKeys(getExpenseBusinessDate(expense), today) > 0 &&
      compareDateKeys(getExpenseBusinessDate(expense), horizonEnd) <= 0,
  )
}

function getRequiredAvailableByDate(input: {
  date: ISODateString
  today: ISODateString
  settings: Settings
  balance: BalanceEstimate
  activeTarget: CheckpointOccurrence | null
  overdueProtectedTotal: number
  inflows: CheckpointOccurrence[]
  outflows: CheckpointOccurrence[]
  optionalExpenses: OptionalExpense[]
}) {
  return (
    input.balance.amount +
    sumAmounts(
      input.inflows.filter((occurrence) => compareDateKeys(occurrence.date, input.date) <= 0),
      (occurrence) => occurrence.amount,
    ) -
    sumAmounts(
      input.outflows.filter((occurrence) => compareDateKeys(occurrence.date, input.date) <= 0),
      (occurrence) => occurrence.amount,
    ) -
    sumAmounts(
      input.optionalExpenses.filter((expense) => compareDateKeys(getExpenseBusinessDate(expense), input.date) <= 0),
      (expense) => expense.amount,
    ) -
    getActiveTargetRequirement(input.activeTarget, input.date, input.today) -
    input.overdueProtectedTotal -
    input.settings.reserveBuffer
  )
}

function getDailyLimitCapForDate(input: {
  kind: DailyLimitCap['kind']
  date: ISODateString
  spendingEnd: ISODateString
  today: ISODateString
  settings: Settings
  balance: BalanceEstimate
  activeTarget: CheckpointOccurrence | null
  overdueProtectedTotal: number
  inflows: CheckpointOccurrence[]
  outflows: CheckpointOccurrence[]
  optionalExpenses: OptionalExpense[]
}): DailyLimitCap {
  const divisor = getSpendDaysCountThroughDate(input.today, minDateKey(input.date, input.spendingEnd), input.settings)
  return {
    kind: input.kind,
    amount: getRequiredAvailableByDate(input) / divisor,
    divisor,
  }
}

function getPrefixLiquidityCap(input: {
  today: ISODateString
  horizonEnd: ISODateString
  spendingEnd: ISODateString
  settings: Settings
  balance: BalanceEstimate
  activeTarget: CheckpointOccurrence | null
  overdueProtectedTotal: number
  inflows: CheckpointOccurrence[]
  outflows: CheckpointOccurrence[]
  optionalExpenses: OptionalExpense[]
}) {
  return listDateRange(input.today, input.horizonEnd).reduce<DailyLimitCap | null>((lowestCap, date) => {
    const cap = getDailyLimitCapForDate({ ...input, kind: 'prefix', date })
    return !lowestCap || cap.amount < lowestCap.amount ? cap : lowestCap
  }, null)
}

function getActiveTargetCap(input: {
  today: ISODateString
  spendingEnd: ISODateString
  settings: Settings
  balance: BalanceEstimate
  activeTarget: CheckpointOccurrence | null
  overdueProtectedTotal: number
  inflows: CheckpointOccurrence[]
  outflows: CheckpointOccurrence[]
  optionalExpenses: OptionalExpense[]
}) {
  if (!input.activeTarget) {
    return null
  }

  const targetDate =
    compareDateKeys(input.activeTarget.date, input.today) < 0 ? input.today : input.activeTarget.date
  return getDailyLimitCapForDate({
    ...input,
    kind: 'active_target',
    date: targetDate,
  })
}

function selectLowestCap(caps: DailyLimitCap[]) {
  return caps.reduce((lowestCap, cap) => (cap.amount < lowestCap.amount ? cap : lowestCap))
}

function hasMonthlyRecurringIncome(input: FinancialPlanInput) {
  return getMonthlyCheckpoints(input).some((checkpoint) => checkpoint.effect === 'inflow')
}

function getDailySpendingEnd(
  input: FinancialPlanInput,
  planningWindow: PlanningWindow,
  horizonEnd: ISODateString,
) {
  if (planningWindow.mode === 'fallback') {
    return horizonEnd
  }

  if (planningWindow.mode === 'survival' && hasMonthlyRecurringIncome(input)) {
    return horizonEnd
  }

  return planningWindow.endDate
}

export function calculateSafeDailyLimit(input: FinancialPlanInput): SafeDailyLimitResult {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const balance = getCurrentBalanceEstimate(input)

  if (balance.setupIncomplete) {
    return { amount: 0, divisor: 1 }
  }

  const planningWindow = getActivePlanningWindow(input)
  const horizonEnd = maxDateKey([getCalculationHorizonEnd(input), planningWindow.endDate])
  const spendingEnd = getDailySpendingEnd(input, planningWindow, horizonEnd)
  const horizonDays = diffInCalendarDays(horizonEnd, today)
  const occurrences = buildCheckpointOccurrences(input, horizonDays)
  const activeTarget = getActiveTargetOccurrence(occurrences, settings, today)
  const activeGoalContribution = getActiveGoalContributionPlan(input, balance, occurrences)
  const activeGoal = getActiveSavingsGoal(input, settings)
  const goalContributionOccurrence = goalContributionToOccurrence(activeGoalContribution, activeGoal)
  const overdueProtectedTotal = sumAmounts(
    getOverduePlannedOutflows(input, today),
    (occurrence) => occurrence.amount,
  )
  const inflows = getWindowInflows(occurrences, today, horizonEnd)
  const outflows = [
    ...getWindowOutflows(occurrences, today, horizonEnd),
    ...(goalContributionOccurrence ? [goalContributionOccurrence] : []),
  ]
  const optionalExpenses = getFutureOptionalExpenses(input, today, horizonEnd)
  const prefixLiquidityCap = getPrefixLiquidityCap({
    today,
    horizonEnd,
    spendingEnd,
    settings,
    balance,
    activeTarget,
    overdueProtectedTotal,
    inflows,
    outflows,
    optionalExpenses,
  })
  const activeTargetCap = getActiveTargetCap({
    today,
    spendingEnd,
    settings,
    balance,
    activeTarget,
    overdueProtectedTotal,
    inflows,
    outflows,
    optionalExpenses,
  })
  const recurringPeriodCap = getRecurringPeriodCap(input, settings, today, activeGoalContribution)
  const recoveryCap = getRecoveryCap({
    plan: input,
    today,
    occurrences,
    recurringPeriodCap,
  })
  const caps = [prefixLiquidityCap, activeTargetCap, recurringPeriodCap, recoveryCap].filter(
    (cap): cap is DailyLimitCap => cap !== null,
  )
  const selectedLimit = selectLowestCap(caps)

  return {
    amount: roundDailyAmount(Math.max(0, selectedLimit.amount), settings.roundingMode),
    divisor: selectedLimit.divisor,
  }
}

export function buildDailyForecast(input: FinancialPlanInput): DailyForecastItem[] {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const balance = getCurrentBalanceEstimate(input)
  const planningWindow = getActivePlanningWindow(input)
  const horizonEnd = maxDateKey([getCalculationHorizonEnd(input), planningWindow.endDate])
  const spendingEnd = getDailySpendingEnd(input, planningWindow, horizonEnd)
  const horizonDays = diffInCalendarDays(horizonEnd, today)
  const occurrences = buildCheckpointOccurrences(input, horizonDays)
  const activeTarget = getActiveTargetOccurrence(occurrences, settings, today)
  const activeGoalContribution = getActiveGoalContributionPlan(input, balance, occurrences)
  const activeGoal = getActiveSavingsGoal(input, settings)
  const goalContributionOccurrence = goalContributionToOccurrence(activeGoalContribution, activeGoal)
  const overdueProtectedTotal = sumAmounts(
    getOverduePlannedOutflows(input, today),
    (occurrence) => occurrence.amount,
  )
  const dailyLimit = calculateSafeDailyLimit(input)

  return simulateDailyLimit({
    today,
    windowEnd: spendingEnd,
    horizonEnd,
    settings,
    startingBalance: balance.amount,
    candidateDailyLimit: dailyLimit.amount,
    activeTarget,
    overdueProtectedTotal,
    inflows: getWindowInflows(occurrences, today, horizonEnd),
    outflows: [
      ...getWindowOutflows(occurrences, today, horizonEnd),
      ...(goalContributionOccurrence ? [goalContributionOccurrence] : []),
    ],
    optionalExpenses: getFutureOptionalExpenses(input, today, horizonEnd),
  })
}

function getFirstNegativeDate(forecast: DailyForecastItem[]) {
  return forecast.find((day) => day.endingBalance < 0)?.date ?? null
}

function getFirstRiskyDate(forecast: DailyForecastItem[]) {
  return forecast.find((day) => day.isRisky)?.date ?? null
}

function getMinProjectedSurplus(forecast: DailyForecastItem[]) {
  if (forecast.length === 0) {
    return 0
  }

  return Math.round(Math.min(...forecast.map((day) => day.availableSurplus)) * 100) / 100
}

export function getRiskState(input: FinancialPlanInput): RiskState {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const balance = getCurrentBalanceEstimate(input)
  const forecast = buildDailyForecast(input)
  const overduePlannedOutflows = getOverduePlannedOutflows(input, today)
  const firstNegativeDate = getFirstNegativeDate(forecast)
  const firstRiskyDate = getFirstRiskyDate(forecast)
  const warningReasons: string[] = []
  const dangerReasons: string[] = []
  const dailyLimit = calculateSafeDailyLimit(input)
  const hasRecurringIncome = hasMonthlyRecurringIncome(input)
  const horizonDays = diffInCalendarDays(getCalculationHorizonEnd(input), today)
  const occurrences = buildCheckpointOccurrences(input, horizonDays)
  const activeGoalContribution = getActiveGoalContributionPlan(input, balance, occurrences)
  const recurringMonthly = getRecurringMonthlySummary(input, settings, activeGoalContribution)

  if (balance.setupIncomplete) {
    dangerReasons.push('Current balance is missing.')
  }

  if (hasRecurringIncome && recurringMonthly.shortfall > 0) {
    dangerReasons.push(
      `Monthly recurring checkpoints spend ${recurringMonthly.shortfall} more than monthly recurring income.`,
    )
  }

  if (firstNegativeDate) {
    dangerReasons.push(`Projected balance turns negative on ${firstNegativeDate}.`)
  }

  if (firstRiskyDate) {
    dangerReasons.push(`Protected money is not available on ${firstRiskyDate}.`)
  }

  if (overduePlannedOutflows.length > 0) {
    dangerReasons.push('An overdue planned payment needs resolution.')
  }

  if (activeGoalContribution?.difficulty === 'unfunded') {
    warningReasons.push('The current savings contribution does not fit after mandatory payments.')
  }

  if (dailyLimit.amount < settings.lowDailyThreshold) {
    warningReasons.push('Daily safe limit is below the configured low threshold.')
  }

  if (getActivePlanningWindow(input).mode === 'fallback') {
    warningReasons.push('No future income or active target is scheduled.')
  }

  return {
    riskLevel: dangerReasons.length > 0 ? 'danger' : warningReasons.length > 0 ? 'warning' : 'safe',
    warningReasons,
    dangerReasons,
    firstNegativeDate,
    firstRiskyDate,
  }
}

function getDailySafeToSpend(
  input: FinancialPlanInput,
  settings: Settings,
  dailySafeLimit: number,
) {
  if (settings.calculationMode !== 'detailed') {
    return dailySafeLimit
  }

  const today = toDateKey(input.today)
  return getDetailedDayExpenseSummaryAfterCorrection(
    input.optionalExpenses,
    input.balanceCorrections,
    today,
    dailySafeLimit,
  ).remainingAmount
}

export function createFinancialPlan(input: FinancialPlanInput): CalculationSnapshot {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const balance = getCurrentBalanceEstimate(input)
  const planningWindow = getActivePlanningWindow(input)
  const horizonEnd = maxDateKey([getCalculationHorizonEnd(input), planningWindow.endDate])
  const horizonDays = diffInCalendarDays(horizonEnd, today)
  const occurrences = buildCheckpointOccurrences(input, horizonDays)
  const activeTargetReserve = getActiveTargetOccurrence(occurrences, settings, today)
  const overduePlannedOutflows = getOverduePlannedOutflows(input, today)
  const dailyLimit = calculateSafeDailyLimit(input)
  const dailySafeToSpend = getDailySafeToSpend(input, settings, dailyLimit.amount)
  const activeGoalContributionBase = getActiveGoalContributionPlan(input, balance, occurrences)
  const activeGoalContribution = activeGoalContributionBase
    ? {
        ...activeGoalContributionBase,
        difficulty: activeGoalContributionBase.difficulty === 'feasible' &&
          activeGoalContributionBase.status !== 'complete' &&
          dailyLimit.amount < settings.lowDailyThreshold
          ? 'hard' as const
          : activeGoalContributionBase.difficulty,
      }
    : null
  const forecast = buildDailyForecast(input)
  const riskState = getRiskState(input)
  const recurringMonthly = getRecurringMonthlySummary(input, settings, activeGoalContribution)
  const pendingGoalContribution = activeGoalContribution &&
    (activeGoalContribution.status === 'planned' || activeGoalContribution.status === 'overdue')
    ? activeGoalContribution.contributionAmount
    : 0
  const protectedAmount =
    settings.reserveBuffer +
    sumAmounts(overduePlannedOutflows, (occurrence) => occurrence.amount) +
    (activeTargetReserve ? activeTargetReserve.amount : 0) +
    pendingGoalContribution

  return {
    today,
    setupIncomplete: balance.setupIncomplete,
    currentBalance: balance.amount,
    balanceConfidence: balance.confidence,
    missedCheckInDates: balance.missedCheckInDates,
    shouldAskForBalanceCorrection: balance.shouldAskForBalanceCorrection,
    planningWindow,
    activeTargetReserve,
    activeGoalContribution,
    overduePlannedOutflows,
    protectedAmount,
    dailySafeLimit: dailyLimit.amount,
    dailySafeToSpend,
    divisor: dailyLimit.divisor,
    riskLevel: riskState.riskLevel,
    warningReasons: riskState.warningReasons,
    dangerReasons: riskState.dangerReasons,
    firstNegativeDate: riskState.firstNegativeDate,
    firstRiskyDate: riskState.firstRiskyDate,
    minProjectedSurplus: getMinProjectedSurplus(forecast),
    recurringMonthly,
    forecast,
  }
}

export function calculateFinancialSnapshot(input: FinancialSnapshotInput): CalculationSnapshot {
  return createFinancialPlan(input)
}

export function applyDailyCheckIn(input: DailyCheckInInput): DailyCheckInResult {
  const timestamp = input.recordedAt ?? new Date().toISOString()
  const date = toDateKey(input.date)
  const estimatedSpendAmount = getDailyCheckInSpendAmount(input)
  const checkIn: DailyCheckIn = {
    id: getDailyCheckInId(date),
    date,
    recordedAt: timestamp,
    status: input.status,
    dailyLimitSnapshot: input.dailyLimitSnapshot,
    deltaAmount: input.deltaAmount,
    estimatedSpendAmount,
    note: input.note?.trim() || undefined,
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  return {
    checkIn,
    estimatedSpendAmount,
  }
}

function buildHypotheticalExpense(input: AffordabilityInput, today: ISODateString): OptionalExpense {
  const date = toDateKey(input.date ?? today)
  const dateTime = `${date}T23:59:59.999Z`

  return {
    id: 'hypothetical-purchase',
    amount: input.amount,
    date,
    dateTime,
    categoryId: input.categoryId,
    necessity: 'optional',
    note: input.note?.trim() || undefined,
    createdAt: dateTime,
    updatedAt: dateTime,
  }
}

export function simulatePurchase(
  state: FinancialPlanInput,
  purchase: AffordabilityInput,
): AffordabilityResult {
  const settings = getSettings(state.settings)
  const today = toDateKey(state.today)
  const amount = purchase.amount

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Purchase amount must be greater than zero.')
  }

  const before = createFinancialPlan(state)
  const purchaseDate = toDateKey(purchase.date ?? today)
  const nextState: FinancialPlanInput = {
    ...state,
    optionalExpenses: [...state.optionalExpenses, buildHypotheticalExpense(purchase, today)],
  }
  const after = createFinancialPlan(nextState)
  const firstNegativeDate = getFirstNegativeDate(after.forecast)
  const firstRiskyDay = after.forecast.find((day) => day.isRisky)
  const minProjectedSurplusAfterPurchase = getMinProjectedSurplus(after.forecast)
  const isTechnicallyAffordable = firstNegativeDate === null && firstRiskyDay === undefined
  const isPracticallyDangerous =
    isTechnicallyAffordable &&
    (after.dailySafeLimit < settings.lowDailyThreshold ||
      minProjectedSurplusAfterPurchase <= settings.reserveBuffer)
  const protectedHorizonEnd = after.forecast.at(-1)?.date ?? after.planningWindow.endDate

  return {
    amount,
    date: purchaseDate,
    isTechnicallyAffordable,
    isPracticallyDangerous,
    dailyLimitBeforePurchase: before.dailySafeLimit,
    dailyLimitAfterPurchase: after.dailySafeLimit,
    minProjectedSurplusAfterPurchase,
    firstNegativeDate: firstNegativeDate ?? undefined,
    affectedCheckpointId: firstRiskyDay?.checkpointIds[0],
    message: isTechnicallyAffordable
      ? `If you spend ${amount} now, your daily limit becomes ${after.dailySafeLimit} through ${protectedHorizonEnd}.`
      : `This creates a shortfall on ${firstNegativeDate ?? firstRiskyDay?.date ?? protectedHorizonEnd}.`,
    snapshot: after,
  }
}

export const checkAffordability = simulatePurchase
