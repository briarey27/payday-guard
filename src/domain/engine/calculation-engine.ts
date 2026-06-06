import { DEFAULT_SETTINGS } from '@/domain/constants'
import type {
  BalanceConfidence,
  BalanceCorrection,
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
  'MVP protects only the target reserve referenced by settings.activePlanningTargetId.',
  'Overdue planned outflows stay protected and force riskLevel = danger until resolved.',
] as const

export interface FinancialPlanInput {
  today: ISODateString
  checkpoints: FinancialCheckpoint[]
  balanceCorrections: BalanceCorrection[]
  dailyCheckIns: DailyCheckIn[]
  optionalExpenses: OptionalExpense[]
  settings?: Settings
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
  priority: FinancialCheckpoint['priority']
  status: FinancialCheckpoint['status']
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

export interface CalculationSnapshot {
  today: ISODateString
  setupIncomplete: boolean
  currentBalance: number
  balanceConfidence: BalanceConfidence
  missedCheckInDates: ISODateString[]
  shouldAskForBalanceCorrection: boolean
  planningWindow: PlanningWindow
  activeTargetReserve: CheckpointOccurrence | null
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
    return Math.round(scaled) / 100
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
  horizonDays = getSettings(input.settings).forecastHorizonDays,
): CheckpointOccurrence[] {
  const today = toDateKey(input.today)
  const forecastEnd = addDays(today, horizonDays)
  const rangeStart = addDays(today, -horizonDays)
  const occurrences: CheckpointOccurrence[] = []

  for (const checkpoint of input.checkpoints) {
    if (checkpoint.status === 'archived' || checkpoint.status === 'skipped') {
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

      occurrences.push({
        id: `${checkpoint.id}:${date}`,
        checkpointId: checkpoint.id,
        title: checkpoint.title,
        kind: checkpoint.kind,
        effect: checkpoint.effect,
        amount: checkpoint.amount,
        date,
        priority: checkpoint.priority,
        status: checkpoint.status,
        source: checkpoint,
      })
    }
  }

  return sortByDate(occurrences, (occurrence) => occurrence.date)
}

function getCheckInSpendAmount(checkIn: Pick<DailyCheckIn, 'status' | 'dailyLimitSnapshot' | 'deltaAmount'>) {
  const deltaAmount = checkIn.deltaAmount ?? 0

  if (checkIn.status === 'under_limit') {
    return Math.max(0, checkIn.dailyLimitSnapshot - deltaAmount)
  }

  if (checkIn.status === 'over_limit') {
    return checkIn.dailyLimitSnapshot + deltaAmount
  }

  return checkIn.dailyLimitSnapshot
}

function isExpenseAfterAnchor(expense: OptionalExpense, anchor: BalanceCorrection) {
  const expenseDate = toDateKey(expense.dateTime)
  const anchorDate = toDateKey(anchor.dateTime)

  if (compareDateKeys(expenseDate, anchorDate) < 0) {
    return false
  }

  if (compareDateKeys(expenseDate, anchorDate) > 0) {
    return true
  }

  return isAfterTimestamp(expense.dateTime, anchor.dateTime)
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

function getExactExpenseDates(expenses: OptionalExpense[]) {
  return new Set(expenses.map((expense) => toDateKey(expense.dateTime)))
}

function getEligibleCheckIns(
  checkIns: DailyCheckIn[],
  exactExpenses: OptionalExpense[],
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
  return occurrences.filter(
    (occurrence) =>
      occurrence.status === 'completed' &&
      compareDateKeys(occurrence.date, today) <= 0 &&
      isAfterTimestamp(occurrence.source.updatedAt, anchor.dateTime),
  )
}

function getMissedCheckInDates(
  anchor: BalanceCorrection | null,
  checkIns: DailyCheckIn[],
  exactExpenses: OptionalExpense[],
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
    (expense) => compareDateKeys(toDateKey(expense.dateTime), today) <= 0 && isExpenseAfterAnchor(expense, anchor),
  )
  const eligibleCheckIns = getEligibleCheckIns(
    input.dailyCheckIns,
    exactExpensesAfterAnchor,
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
  const missedCheckInDates = getMissedCheckInDates(anchor, input.dailyCheckIns, exactExpensesAfterAnchor, today)
  const confidence = getBalanceConfidence(anchor, input.dailyCheckIns, missedCheckInDates, today, settings)

  const amount =
    anchor.amount +
    sumAmounts(completedInflows, (occurrence) => occurrence.amount) -
    sumAmounts(completedOutflows, (occurrence) => occurrence.amount) -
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

function isSpendingDay(date: ISODateString, today: ISODateString, windowEnd: ISODateString, settings: Settings) {
  if (compareDateKeys(windowEnd, date) === 0) {
    return compareDateKeys(date, today) === 0
  }

  if (!settings.includeTodayAsSpendDay && compareDateKeys(date, today) === 0) {
    return false
  }

  return compareDateKeys(date, windowEnd) < 0
}

function getSpendingDivisor(today: ISODateString, windowEnd: ISODateString, settings: Settings) {
  if (compareDateKeys(windowEnd, today) === 0) {
    return 1
  }

  const distance = diffInCalendarDays(windowEnd, today)
  return Math.max(1, settings.includeTodayAsSpendDay ? distance : distance - 1)
}

function getOverduePlannedOutflows(occurrences: CheckpointOccurrence[], today: ISODateString) {
  return occurrences.filter(
    (occurrence) =>
      occurrence.effect === 'outflow' &&
      occurrence.status === 'planned' &&
      compareDateKeys(occurrence.date, today) < 0,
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
    const expenseDate = toDateKey(expense.dateTime)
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

function isCandidateValid(forecast: DailyForecastItem[]) {
  return forecast.every((day) => day.endingBalance >= 0 && day.projectedSurplus >= 0)
}

export function calculateSafeDailyLimit(input: FinancialPlanInput): SafeDailyLimitResult {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const balance = getCurrentBalanceEstimate(input)

  if (balance.setupIncomplete) {
    return { amount: 0, divisor: 1 }
  }

  const planningWindow = getActivePlanningWindow(input)
  const occurrences = buildCheckpointOccurrences(input)
  const activeTarget = getActiveTargetOccurrence(occurrences, settings, today)
  const overdueProtectedTotal = sumAmounts(
    getOverduePlannedOutflows(occurrences, today),
    (occurrence) => occurrence.amount,
  )
  const divisor = getSpendingDivisor(today, planningWindow.endDate, settings)
  const windowInflows = getWindowInflows(occurrences, today, planningWindow.endDate)
  const windowOutflows = getWindowOutflows(occurrences, today, planningWindow.endDate)
  let low = 0
  let high = Math.max(0, balance.amount + sumAmounts(windowInflows, (occurrence) => occurrence.amount))

  for (let index = 0; index < 48; index += 1) {
    const candidate = (low + high) / 2
    const forecast = simulateDailyLimit({
      today,
      windowEnd: planningWindow.endDate,
      settings,
      startingBalance: balance.amount,
      candidateDailyLimit: candidate,
      activeTarget,
      overdueProtectedTotal,
      inflows: windowInflows,
      outflows: windowOutflows,
      optionalExpenses: input.optionalExpenses.filter(
        (expense) =>
          compareDateKeys(toDateKey(expense.dateTime), today) > 0 &&
          compareDateKeys(toDateKey(expense.dateTime), planningWindow.endDate) <= 0,
      ),
    })

    if (isCandidateValid(forecast)) {
      low = candidate
    } else {
      high = candidate
    }
  }

  return {
    amount: roundDailyAmount(low, settings.roundingMode),
    divisor,
  }
}

export function buildDailyForecast(input: FinancialPlanInput): DailyForecastItem[] {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const balance = getCurrentBalanceEstimate(input)
  const planningWindow = getActivePlanningWindow(input)
  const occurrences = buildCheckpointOccurrences(input)
  const activeTarget = getActiveTargetOccurrence(occurrences, settings, today)
  const overdueProtectedTotal = sumAmounts(
    getOverduePlannedOutflows(occurrences, today),
    (occurrence) => occurrence.amount,
  )
  const dailyLimit = calculateSafeDailyLimit(input)
  const horizonEnd = addDays(today, settings.forecastHorizonDays)

  return simulateDailyLimit({
    today,
    windowEnd: planningWindow.endDate,
    horizonEnd,
    settings,
    startingBalance: balance.amount,
    candidateDailyLimit: dailyLimit.amount,
    activeTarget,
    overdueProtectedTotal,
    inflows: getWindowInflows(occurrences, today, horizonEnd),
    outflows: getWindowOutflows(occurrences, today, horizonEnd),
    optionalExpenses: input.optionalExpenses.filter(
      (expense) =>
        compareDateKeys(toDateKey(expense.dateTime), today) > 0 &&
        compareDateKeys(toDateKey(expense.dateTime), horizonEnd) <= 0,
    ),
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
  const occurrences = buildCheckpointOccurrences(input)
  const overduePlannedOutflows = getOverduePlannedOutflows(occurrences, today)
  const firstNegativeDate = getFirstNegativeDate(forecast)
  const firstRiskyDate = getFirstRiskyDate(forecast)
  const warningReasons: string[] = []
  const dangerReasons: string[] = []
  const dailyLimit = calculateSafeDailyLimit(input)

  if (balance.setupIncomplete) {
    dangerReasons.push('Current balance is missing.')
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

export function createFinancialPlan(input: FinancialPlanInput): CalculationSnapshot {
  const settings = getSettings(input.settings)
  const today = toDateKey(input.today)
  const balance = getCurrentBalanceEstimate(input)
  const planningWindow = getActivePlanningWindow(input)
  const occurrences = buildCheckpointOccurrences(input)
  const activeTargetReserve = getActiveTargetOccurrence(occurrences, settings, today)
  const overduePlannedOutflows = getOverduePlannedOutflows(occurrences, today)
  const dailyLimit = calculateSafeDailyLimit(input)
  const forecast = buildDailyForecast(input)
  const riskState = getRiskState(input)
  const protectedAmount =
    settings.reserveBuffer +
    sumAmounts(overduePlannedOutflows, (occurrence) => occurrence.amount) +
    (activeTargetReserve ? activeTargetReserve.amount : 0)

  return {
    today,
    setupIncomplete: balance.setupIncomplete,
    currentBalance: balance.amount,
    balanceConfidence: balance.confidence,
    missedCheckInDates: balance.missedCheckInDates,
    shouldAskForBalanceCorrection: balance.shouldAskForBalanceCorrection,
    planningWindow,
    activeTargetReserve,
    overduePlannedOutflows,
    protectedAmount,
    dailySafeLimit: dailyLimit.amount,
    dailySafeToSpend: dailyLimit.amount,
    divisor: dailyLimit.divisor,
    riskLevel: riskState.riskLevel,
    warningReasons: riskState.warningReasons,
    dangerReasons: riskState.dangerReasons,
    firstNegativeDate: riskState.firstNegativeDate,
    firstRiskyDate: riskState.firstRiskyDate,
    minProjectedSurplus: getMinProjectedSurplus(forecast),
    forecast,
  }
}

export function calculateFinancialSnapshot(input: FinancialSnapshotInput): CalculationSnapshot {
  return createFinancialPlan(input)
}

export function applyDailyCheckIn(input: DailyCheckInInput): DailyCheckInResult {
  const timestamp = input.recordedAt ?? new Date().toISOString()
  const estimatedSpendAmount = getCheckInSpendAmount(input)
  const checkIn: DailyCheckIn = {
    id: crypto.randomUUID(),
    date: toDateKey(input.date),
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
  const activeWindowForecast = after.forecast.filter(
    (day) => compareDateKeys(day.date, after.planningWindow.endDate) <= 0,
  )
  const firstNegativeDate = getFirstNegativeDate(activeWindowForecast)
  const firstRiskyDay = activeWindowForecast.find((day) => day.isRisky)
  const minProjectedSurplusAfterPurchase = getMinProjectedSurplus(activeWindowForecast)
  const isTechnicallyAffordable = firstNegativeDate === null && firstRiskyDay === undefined
  const isPracticallyDangerous =
    isTechnicallyAffordable &&
    (after.dailySafeLimit < settings.lowDailyThreshold ||
      minProjectedSurplusAfterPurchase <= settings.reserveBuffer)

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
      ? `If you spend ${amount} now, your daily limit becomes ${after.dailySafeLimit} until ${after.planningWindow.endDate}.`
      : `This creates a shortfall on ${firstNegativeDate ?? firstRiskyDay?.date ?? after.planningWindow.endDate}.`,
    snapshot: after,
  }
}

export const checkAffordability = simulatePurchase
