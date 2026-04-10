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
  addDays,
  compareDateKeys,
  diffInCalendarDays,
  isDateOnOrAfter,
  isDateOnOrBefore,
  listDateRange,
  toDateKey,
} from '@/shared/lib/date'

export const ENGINE_ASSUMPTIONS = [
  'Obligations due today are treated as still needing protection, so current balance subtracts only obligations strictly before today.',
  'When includeTodayInDivision is false, the divisor removes the current day from the spending window.',
  'Date comparisons use the calendar-day part of ISO strings to avoid timezone drift in pure calculations.',
] as const

export interface FinancialSnapshotInput {
  today: ISODateString
  incomes: IncomeEvent[]
  obligations: Obligation[]
  expenses: Expense[]
  settings?: Settings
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
  protectedObligations: Obligation[]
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
  if (roundingMode === 'nearest') {
    return Math.round(value)
  }

  return Math.floor(value)
}

function getForecastBoundary(today: ISODateString, settings: Settings, nextIncomeDate: ISODateString | null) {
  if (nextIncomeDate) {
    return nextIncomeDate
  }

  return addDays(today, settings.forecastHorizonDays)
}

function getFutureIncomeEvents(today: ISODateString, incomes: IncomeEvent[]) {
  return incomes.filter((income) => {
    const incomeDate = toDateKey(income.date)

    if (income.status === 'planned') {
      return isDateOnOrAfter(incomeDate, today)
    }

    return compareDateKeys(incomeDate, today) > 0
  })
}

function getCurrentBalance(today: ISODateString, incomes: IncomeEvent[], obligations: Obligation[], expenses: Expense[]) {
  const receivedIncomeTotal = sumAmounts(
    incomes.filter((income) => income.status === 'received' && isDateOnOrBefore(toDateKey(income.date), today)),
    (income) => income.amount,
  )
  const expenseTotal = sumAmounts(
    expenses.filter((expense) => isDateOnOrBefore(toDateKey(expense.date), today)),
    (expense) => expense.amount,
  )
  const pastDueObligationsTotal = sumAmounts(
    obligations.filter((obligation) => compareDateKeys(toDateKey(obligation.dueDate), today) < 0),
    (obligation) => obligation.amount,
  )

  return receivedIncomeTotal - expenseTotal - pastDueObligationsTotal
}

function getNextIncomeDate(today: ISODateString, incomes: IncomeEvent[]) {
  const nextIncome = sortByDate(
    incomes.filter((income) => compareDateKeys(toDateKey(income.date), today) > 0),
    (income) => income.date,
  )[0]

  return nextIncome ? toDateKey(nextIncome.date) : null
}

function getProtectedObligations(today: ISODateString, boundaryDate: ISODateString, obligations: Obligation[]) {
  return sortByDate(
    obligations.filter((obligation) => {
      const dueDate = toDateKey(obligation.dueDate)
      return compareDateKeys(dueDate, today) >= 0 && compareDateKeys(dueDate, boundaryDate) < 0
    }),
    (obligation) => obligation.dueDate,
  )
}

function getDivisor(today: ISODateString, boundaryDate: ISODateString, settings: Settings) {
  const dayDistance = diffInCalendarDays(boundaryDate, today)

  if (settings.includeTodayInDivision) {
    return Math.max(1, dayDistance)
  }

  return Math.max(1, dayDistance - 1)
}

function buildForecast(
  today: ISODateString,
  currentBalance: number,
  incomes: IncomeEvent[],
  obligations: Obligation[],
  expenses: Expense[],
  settings: Settings,
) {
  const forecastEnd = addDays(today, settings.forecastHorizonDays)
  const incomeLookup = new Map<string, number>()
  const obligationLookup = new Map<string, number>()
  const expenseLookup = new Map<string, number>()

  for (const income of getFutureIncomeEvents(today, incomes)) {
    const key = toDateKey(income.date)
    incomeLookup.set(key, (incomeLookup.get(key) ?? 0) + income.amount)
  }

  for (const obligation of obligations) {
    const key = toDateKey(obligation.dueDate)
    if (compareDateKeys(key, today) >= 0) {
      obligationLookup.set(key, (obligationLookup.get(key) ?? 0) + obligation.amount)
    }
  }

  for (const expense of expenses) {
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

export function calculateFinancialSnapshot(input: FinancialSnapshotInput): CalculationSnapshot {
  const settings = input.settings ?? DEFAULT_SETTINGS
  const today = toDateKey(input.today)
  const currentBalance = getCurrentBalance(today, input.incomes, input.obligations, input.expenses)
  const nextIncomeDate = getNextIncomeDate(today, input.incomes)
  const boundaryDate = getForecastBoundary(today, settings, nextIncomeDate)
  const protectedObligations = getProtectedObligations(today, boundaryDate, input.obligations)
  const protectedBeforeNextIncome = sumAmounts(protectedObligations, (obligation) => obligation.amount)
  const freeCashBeforeNextIncome = currentBalance - protectedBeforeNextIncome - settings.reserveBuffer
  const divisor = getDivisor(today, boundaryDate, settings)
  const dailySafeToSpend = roundDailyAmount(Math.max(0, freeCashBeforeNextIncome) / divisor, settings.roundingMode)
  const forecast = buildForecast(today, currentBalance, input.incomes, input.obligations, input.expenses, settings)
  const firstNegativeDate = getFirstNegativeDate(forecast)
  const nextIncomeAmount =
    nextIncomeDate === null
      ? 0
      : sumAmounts(
          input.incomes.filter((income) => toDateKey(income.date) === nextIncomeDate),
          (income) => income.amount,
        )

  const baseSnapshot = {
    today,
    currentBalance,
    nextIncomeDate,
    nextIncomeAmount,
    boundaryDate,
    protectedBeforeNextIncome,
    protectedObligations,
    freeCashBeforeNextIncome,
    dailySafeToSpend,
    daysUntilNextIncome: diffInCalendarDays(boundaryDate, today),
    divisor,
    firstNegativeDate,
    forecast,
  }

  return {
    ...baseSnapshot,
    warningReasons: getWarningReasons(baseSnapshot, settings),
    riskLevel: getRiskLevel(baseSnapshot, settings),
  }
}

export function checkAffordability(
  input: FinancialSnapshotInput & {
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
    createdAt: `${expenseDate}T00:00:00.000Z`,
    updatedAt: `${expenseDate}T00:00:00.000Z`,
  }

  const snapshot = calculateFinancialSnapshot({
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
