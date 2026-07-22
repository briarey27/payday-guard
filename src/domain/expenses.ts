import type {
  BalanceCorrection,
  CategoryKind,
  ExpenseNecessity,
  ISODateString,
  OptionalExpense,
} from '@/domain/types'
import { compareDateKeys, toDateKey } from '@/shared/lib/date'

export function getExpenseBusinessDate(
  expense: Pick<OptionalExpense, 'date' | 'dateTime'>,
) {
  return toDateKey(expense.date ?? expense.dateTime)
}

export function getExpenseNecessity(categoryKind: CategoryKind): ExpenseNecessity {
  if (categoryKind === 'other') {
    return 'unknown'
  }

  return categoryKind
}

export function isExpenseAfterBalanceCorrection(
  expense: OptionalExpense,
  correction: BalanceCorrection,
) {
  const expenseDate = getExpenseBusinessDate(expense)
  const correctionDate = toDateKey(correction.dateTime)
  const dateComparison = compareDateKeys(expenseDate, correctionDate)

  if (dateComparison !== 0) {
    return dateComparison > 0
  }

  return new Date(expense.dateTime).getTime() > new Date(correction.dateTime).getTime()
}

export function getDetailedDayExpenseSummary(
  expenses: OptionalExpense[],
  date: ISODateString,
  fallbackLimit: number,
) {
  const trackedExpenses = expenses
    .filter((expense) => (
      getExpenseBusinessDate(expense) === toDateKey(date) &&
      Number.isFinite(expense.dailyLimitSnapshot)
    ))
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
  const limitSnapshot = trackedExpenses[0]?.dailyLimitSnapshot ?? fallbackLimit
  const spentAmount = trackedExpenses.reduce((total, expense) => total + expense.amount, 0)

  return {
    expenseCount: trackedExpenses.length,
    limitSnapshot,
    remainingAmount: Math.round((limitSnapshot - spentAmount) * 100) / 100,
    spentAmount: Math.round(spentAmount * 100) / 100,
  }
}

export function getDetailedDayExpenseSummaryAfterCorrection(
  expenses: OptionalExpense[],
  balanceCorrections: BalanceCorrection[],
  date: ISODateString,
  fallbackLimit: number,
) {
  const latestCorrection = [...balanceCorrections]
    .sort((left, right) => left.dateTime.localeCompare(right.dateTime))
    .at(-1)
  const eligibleExpenses = latestCorrection
    ? expenses.filter((expense) => isExpenseAfterBalanceCorrection(expense, latestCorrection))
    : expenses

  return getDetailedDayExpenseSummary(eligibleExpenses, date, fallbackLimit)
}
