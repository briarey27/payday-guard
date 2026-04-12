import { DEFAULT_SETTINGS } from '@/domain/constants'
import type {
  Expense,
  IncomeEvent,
  ISODateString,
  Obligation,
  RiskLevel,
  RoundingMode,
  Settings,
} from '@/domain/types'
import {
  addMonths,
  addDays,
  compareDateKeys,
  diffInCalendarDays,
  isDateOnOrAfter,
  isDateOnOrBefore,
  listDateRange,
  parseDateKey,
  resolveMonthlyDate,
  startOfMonth,
  toDateKey,
} from '@/shared/lib/date'

export const ENGINE_ASSUMPTIONS = [
  'Obligations due today are treated as still needing protection, so current balance subtracts only obligations strictly before today.',
  'When a manual current-balance anchor exists, the engine treats it as the source of truth and applies only movements created after that anchor.',
  'When includeTodayInDivision is false, the divisor removes the current day from the spending window.',
  'Date comparisons use the calendar-day part of ISO strings to avoid timezone drift in pure calculations.',
] as const

export interface FinancialPlanInput {
  today: ISODateString
  incomes: IncomeEvent[]
  obligations: Obligation[]
  expenses: Expense[]
  settings?: Settings
}

export type FinancialSnapshotInput = FinancialPlanInput

export interface IncomeBoundary {
  boundaryDate: ISODateString
  boundaryType: 'next_income' | 'forecast_horizon'
  daysUntilBoundary: number
  nextIncomeAmount: number
  nextIncomeDate: ISODateString | null
}

export interface ProtectedObligationsSummary {
  obligations: ScheduledObligation[]
  total: number
}

export interface DailySafeToSpendSummary {
  amount: number
  divisor: number
}

export interface ScheduledIncome {
  id: string
  title: string
  amount: number
  date: ISODateString
  source: IncomeEvent
}

export interface ScheduledObligation extends Obligation {
  dueDate: ISODateString
}

export interface ForecastDay {
  date: ISODateString
  startingBalance: number
  incomesTotal: number
  obligationsTotal: number
  expensesTotal: number
  endingBalance: number
}

export interface CalculationSnapshot {
  today: ISODateString
  currentBalance: number
  nextIncomeDate: ISODateString | null
  nextIncomeAmount: number
  boundaryDate: ISODateString
  protectedBeforeNextIncome: number
  protectedObligations: ScheduledObligation[]
  freeCashBeforeNextIncome: number
  dailySafeToSpend: number
  daysUntilNextIncome: number
  divisor: number
  riskLevel: RiskLevel
  warningReasons: string[]
  firstNegativeDate: ISODateString | null
  forecast: ForecastDay[]
}

export interface AffordabilityCheckResult {
  isAffordable: boolean
  remainingFreeCash: number
  newDailySafeToSpend: number
  firstNegativeDate: ISODateString | null
  warningLevel: RiskLevel
  explanation: string
  snapshot: CalculationSnapshot
}

function sumAmounts<T>(items: T[], getAmount: (item: T) => number) {
  return items.reduce((total, item) => total + getAmount(item), 0)
}

function sortByDate<T>(items: T[], getDate: (item: T) => ISODateString) {
  return [...items].sort((left, right) => compareDateKeys(getDate(left), getDate(right)))
}

function roundDailyAmount(value: number, roundingMode: RoundingMode) {
  const scaled = value * 100

  if (roundingMode === 'nearest') {
    return Math.round(scaled) / 100
  }

  return Math.floor(scaled) / 100
}

function getReferenceStartDate(createdAt: string | undefined, fallbackDate: ISODateString) {
  return createdAt ? toDateKey(createdAt) : toDateKey(fallbackDate)
}

function isAfterTimestamp(timestamp: string | undefined, anchorTimestamp: string) {
  if (!timestamp) {
    return false
  }

  return new Date(timestamp).getTime() > new Date(anchorTimestamp).getTime()
}

function buildHypotheticalExpenseTimestamp(
  expenseDate: ISODateString,
  settings: Settings,
) {
  if (
    settings.balanceAnchorUpdatedAt &&
    toDateKey(settings.balanceAnchorUpdatedAt) === expenseDate
  ) {
    return new Date(new Date(settings.balanceAnchorUpdatedAt).getTime() + 1).toISOString()
  }

  return `${expenseDate}T23:59:59.999Z`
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

function isRecordedIncome(income: IncomeEvent): income is IncomeEvent & { date: ISODateString } {
  return income.status === 'received' && Boolean(income.date)
}

function isPlannedMonthlyIncome(
  income: IncomeEvent,
): income is IncomeEvent & { dayOfMonth: number } {
  return income.status === 'planned' && typeof income.dayOfMonth === 'number'
}

function listScheduledFutureIncomes(
  today: ISODateString,
  incomes: IncomeEvent[],
  settings: Settings,
): ScheduledIncome[] {
  const forecastEnd = addDays(today, settings.forecastHorizonDays)
  const futureIncomes: ScheduledIncome[] = []

  for (const income of incomes) {
    if (isPlannedMonthlyIncome(income)) {
      for (const occurrenceDate of getMonthlyOccurrences(
        income.dayOfMonth,
        today,
        forecastEnd,
        income.createdAt,
      )) {
        if (compareDateKeys(occurrenceDate, today) >= 0) {
          futureIncomes.push({
            id: `${income.id}:${occurrenceDate}`,
            title: income.title,
            amount: income.amount,
            date: occurrenceDate,
            source: income,
          })
        }
      }

      continue
    }

    if (!income.date) {
      continue
    }

    const incomeDate = toDateKey(income.date)

    if (income.status === 'planned') {
      if (isDateOnOrAfter(incomeDate, today)) {
        futureIncomes.push({
          id: income.id,
          title: income.title,
          amount: income.amount,
          date: incomeDate,
          source: income,
        })
      }

      continue
    }

    if (compareDateKeys(incomeDate, today) > 0) {
      futureIncomes.push({
        id: income.id,
        title: income.title,
        amount: income.amount,
        date: incomeDate,
        source: income,
      })
    }
  }

  return sortByDate(futureIncomes, (income) => income.date)
}

function listScheduledObligations(
  obligations: Obligation[],
  rangeStart: ISODateString,
  rangeEnd: ISODateString,
): ScheduledObligation[] {
  const scheduled: ScheduledObligation[] = []

  for (const obligation of obligations) {
    if (typeof obligation.dayOfMonth === 'number') {
      for (const occurrenceDate of getMonthlyOccurrences(
        obligation.dayOfMonth,
        rangeStart,
        rangeEnd,
        obligation.createdAt,
      )) {
        scheduled.push({
          ...obligation,
          dueDate: occurrenceDate,
        })
      }

      continue
    }

    if (!obligation.dueDate) {
      continue
    }

    const dueDate = toDateKey(obligation.dueDate)
    if (compareDateKeys(dueDate, rangeStart) >= 0 && compareDateKeys(dueDate, rangeEnd) <= 0) {
      scheduled.push({
        ...obligation,
        dueDate,
      })
    }
  }

  return sortByDate(scheduled, (obligation) => obligation.dueDate)
}

export function calculateCurrentBalance(input: FinancialPlanInput) {
  const today = toDateKey(input.today)
  const settings = input.settings ?? DEFAULT_SETTINGS

  if (
    typeof settings.balanceAnchorAmount === 'number' &&
    Number.isFinite(settings.balanceAnchorAmount) &&
    settings.balanceAnchorUpdatedAt
  ) {
    const anchorDate = toDateKey(settings.balanceAnchorUpdatedAt)
    const receivedIncomeTotal = sumAmounts(
      input.incomes.filter(
        (income) =>
          isRecordedIncome(income) &&
          isDateOnOrBefore(toDateKey(income.date!), today) &&
          isAfterTimestamp(income.createdAt, settings.balanceAnchorUpdatedAt!),
      ),
      (income) => income.amount,
    )
    const expenseTotal = sumAmounts(
      input.expenses.filter(
        (expense) =>
          isDateOnOrBefore(toDateKey(expense.date), today) &&
          isAfterTimestamp(expense.createdAt, settings.balanceAnchorUpdatedAt!),
      ),
      (expense) => expense.amount,
    )
    const pastDueObligationsTotal = sumAmounts(
      listScheduledObligations(input.obligations, addDays(anchorDate, 1), addDays(today, -1)),
      (obligation) => obligation.amount,
    )

    return settings.balanceAnchorAmount + receivedIncomeTotal - expenseTotal - pastDueObligationsTotal
  }

  const receivedIncomeTotal = sumAmounts(
    input.incomes.filter((income) => isRecordedIncome(income) && isDateOnOrBefore(toDateKey(income.date!), today)),
    (income) => income.amount,
  )
  const expenseTotal = sumAmounts(
    input.expenses.filter((expense) => isDateOnOrBefore(toDateKey(expense.date), today)),
    (expense) => expense.amount,
  )
  const pastDueObligationsTotal = sumAmounts(listScheduledObligations(input.obligations, '1900-01-01', addDays(today, -1)), (obligation) => obligation.amount)

  return receivedIncomeTotal - expenseTotal - pastDueObligationsTotal
}

function getNextIncomeDate(today: ISODateString, incomes: IncomeEvent[], settings: Settings) {
  const nextIncome = listScheduledFutureIncomes(today, incomes, settings).find(
    (income) => compareDateKeys(income.date, today) > 0,
  )

  return nextIncome ? nextIncome.date : null
}

export function findNextIncomeBoundary(input: FinancialPlanInput): IncomeBoundary {
  const settings = input.settings ?? DEFAULT_SETTINGS
  const today = toDateKey(input.today)
  const scheduledIncomes = listScheduledFutureIncomes(today, input.incomes, settings)
  const nextIncomeDate = getNextIncomeDate(today, input.incomes, settings)
  const boundaryDate = nextIncomeDate ?? addDays(today, settings.forecastHorizonDays)
  const nextIncomeAmount =
    nextIncomeDate === null
      ? 0
      : sumAmounts(
          scheduledIncomes.filter((income) => income.date === nextIncomeDate),
          (income) => income.amount,
        )

  return {
    boundaryDate,
    boundaryType: nextIncomeDate === null ? 'forecast_horizon' : 'next_income',
    daysUntilBoundary: diffInCalendarDays(boundaryDate, today),
    nextIncomeAmount,
    nextIncomeDate,
  }
}

export function calculateProtectedObligations(input: FinancialPlanInput): ProtectedObligationsSummary {
  const today = toDateKey(input.today)
  const boundary = findNextIncomeBoundary(input)
  const obligations = listScheduledObligations(input.obligations, today, addDays(boundary.boundaryDate, -1))

  return {
    obligations,
    total: sumAmounts(obligations, (obligation) => obligation.amount),
  }
}

function getDivisor(today: ISODateString, boundaryDate: ISODateString, settings: Settings) {
  const dayDistance = diffInCalendarDays(boundaryDate, today)

  if (settings.includeTodayInDivision) {
    return Math.max(1, dayDistance)
  }

  return Math.max(1, dayDistance - 1)
}

export function calculateFreeCashBeforeNextIncome(input: FinancialPlanInput) {
  const settings = input.settings ?? DEFAULT_SETTINGS
  const currentBalance = calculateCurrentBalance(input)
  const protectedSummary = calculateProtectedObligations(input)

  return currentBalance - protectedSummary.total - settings.reserveBuffer
}

export function calculateDailySafeToSpend(input: FinancialPlanInput): DailySafeToSpendSummary {
  const settings = input.settings ?? DEFAULT_SETTINGS
  const today = toDateKey(input.today)
  const boundary = findNextIncomeBoundary(input)
  const freeCashBeforeNextIncome = calculateFreeCashBeforeNextIncome(input)
  const divisor = getDivisor(today, boundary.boundaryDate, settings)

  return {
    amount: roundDailyAmount(Math.max(0, freeCashBeforeNextIncome) / divisor, settings.roundingMode),
    divisor,
  }
}

export function buildForecast(input: FinancialPlanInput, currentBalance = calculateCurrentBalance(input)) {
  const settings = input.settings ?? DEFAULT_SETTINGS
  const today = toDateKey(input.today)
  const forecastEnd = addDays(today, settings.forecastHorizonDays)
  const incomeLookup = new Map<string, number>()
  const obligationLookup = new Map<string, number>()
  const expenseLookup = new Map<string, number>()

  for (const income of listScheduledFutureIncomes(today, input.incomes, settings)) {
    const key = income.date
    incomeLookup.set(key, (incomeLookup.get(key) ?? 0) + income.amount)
  }

  for (const obligation of listScheduledObligations(input.obligations, today, forecastEnd)) {
    const key = obligation.dueDate
    obligationLookup.set(key, (obligationLookup.get(key) ?? 0) + obligation.amount)
  }

  for (const expense of input.expenses) {
    const key = toDateKey(expense.date)
    if (compareDateKeys(key, today) > 0) {
      expenseLookup.set(key, (expenseLookup.get(key) ?? 0) + expense.amount)
    }
  }

  let rollingBalance = currentBalance

  return listDateRange(today, forecastEnd).map((date) => {
    const startingBalance = rollingBalance
    const incomesTotal = incomeLookup.get(date) ?? 0
    const obligationsTotal = obligationLookup.get(date) ?? 0
    const expensesTotal = expenseLookup.get(date) ?? 0
    const endingBalance = startingBalance + incomesTotal - obligationsTotal - expensesTotal

    rollingBalance = endingBalance

    return {
      date,
      startingBalance,
      incomesTotal,
      obligationsTotal,
      expensesTotal,
      endingBalance,
    }
  })
}

function getFirstNegativeDate(forecast: ForecastDay[]) {
  return forecast.find((day) => day.endingBalance < 0)?.date ?? null
}

function getWarningReasons(snapshot: Omit<CalculationSnapshot, 'warningReasons' | 'riskLevel'>, settings: Settings) {
  const reasons: string[] = []

  if (snapshot.nextIncomeDate === null) {
    reasons.push('No future income is scheduled inside the known data horizon.')
  }

  if (snapshot.dailySafeToSpend <= settings.lowDailyThreshold && snapshot.freeCashBeforeNextIncome > 0) {
    reasons.push('Daily safe-to-spend is below the configured low threshold.')
  }

  if (snapshot.firstNegativeDate) {
    reasons.push(`Projected balance turns negative on ${snapshot.firstNegativeDate}.`)
  }

  if (snapshot.freeCashBeforeNextIncome <= 0) {
    reasons.push('Free cash before the next income boundary is zero or negative.')
  }

  return reasons
}

function getRiskLevel(snapshot: Omit<CalculationSnapshot, 'warningReasons' | 'riskLevel'>, settings: Settings): RiskLevel {
  if (snapshot.firstNegativeDate || snapshot.freeCashBeforeNextIncome <= 0) {
    return 'danger'
  }

  if (snapshot.nextIncomeDate === null || snapshot.dailySafeToSpend <= settings.lowDailyThreshold) {
    return 'warning'
  }

  return 'safe'
}

export function createFinancialPlan(input: FinancialPlanInput): CalculationSnapshot {
  const settings = input.settings ?? DEFAULT_SETTINGS
  const today = toDateKey(input.today)
  const currentBalance = calculateCurrentBalance(input)
  const boundary = findNextIncomeBoundary(input)
  const protectedSummary = calculateProtectedObligations(input)
  const freeCashBeforeNextIncome = currentBalance - protectedSummary.total - settings.reserveBuffer
  const dailySafeToSpendSummary = calculateDailySafeToSpend(input)
  const forecast = buildForecast(input, currentBalance)
  const firstNegativeDate = getFirstNegativeDate(forecast)

  const baseSnapshot = {
    today,
    currentBalance,
    nextIncomeDate: boundary.nextIncomeDate,
    nextIncomeAmount: boundary.nextIncomeAmount,
    boundaryDate: boundary.boundaryDate,
    protectedBeforeNextIncome: protectedSummary.total,
    protectedObligations: protectedSummary.obligations,
    freeCashBeforeNextIncome,
    dailySafeToSpend: dailySafeToSpendSummary.amount,
    daysUntilNextIncome: boundary.daysUntilBoundary,
    divisor: dailySafeToSpendSummary.divisor,
    firstNegativeDate,
    forecast,
  }

  return {
    ...baseSnapshot,
    warningReasons: getWarningReasons(baseSnapshot, settings),
    riskLevel: getRiskLevel(baseSnapshot, settings),
  }
}

export function calculateFinancialSnapshot(input: FinancialSnapshotInput): CalculationSnapshot {
  return createFinancialPlan(input)
}

export function checkAffordability(
  input: FinancialPlanInput & {
    amount: number
    categoryId?: string
    note?: string
    checkDate?: ISODateString
  },
): AffordabilityCheckResult {
  const settings = input.settings ?? DEFAULT_SETTINGS
  const expenseDate = toDateKey(input.checkDate ?? input.today)
  const hypotheticalExpense: Expense = {
    id: 'hypothetical-expense',
    amount: input.amount,
    date: expenseDate,
    categoryId: input.categoryId ?? 'other',
    note: input.note,
    necessity: 'optional',
    createdAt: buildHypotheticalExpenseTimestamp(expenseDate, settings),
    updatedAt: buildHypotheticalExpenseTimestamp(expenseDate, settings),
  }

  const snapshot = createFinancialPlan({
    today: input.today,
    incomes: input.incomes,
    obligations: input.obligations,
    expenses: [...input.expenses, hypotheticalExpense],
    settings,
  })

  const affordabilityWindow = snapshot.nextIncomeDate ?? snapshot.boundaryDate
  const firstNegativeDate = snapshot.forecast.find((day) => {
    if (snapshot.nextIncomeDate) {
      return compareDateKeys(day.date, affordabilityWindow) < 0 && day.endingBalance < 0
    }

    return day.endingBalance < 0
  })?.date ?? null
  const isAffordable = firstNegativeDate === null

  return {
    isAffordable,
    remainingFreeCash: snapshot.freeCashBeforeNextIncome,
    newDailySafeToSpend: snapshot.dailySafeToSpend,
    firstNegativeDate,
    warningLevel: snapshot.riskLevel,
    explanation: isAffordable
      ? 'Purchase stays non-negative before the next income boundary.'
      : `Purchase pushes the projected balance below zero by ${firstNegativeDate}.`,
    snapshot,
  }
}
