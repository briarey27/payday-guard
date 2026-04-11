import type { Category, Expense } from '@/domain/types'
import { addDays, compareDateKeys } from '@/shared/lib/date'

export interface CategoryStat {
  id: string
  name: string
  kind: Category['kind']
  total: number
  count: number
  share: number
}

export interface SpendingSplitEntry {
  kind: 'essential' | 'optional' | 'harmful'
  total: number
  share: number
}

export interface RecentExpenseView extends Expense {
  categoryName: string
}

export interface SpendingStats {
  totalSpent: number
  spentLast7Days: number
  averageExpense: number
  topCategory: CategoryStat | null
  categoryStats: CategoryStat[]
  spendingSplit: SpendingSplitEntry[]
  recentExpenses: RecentExpenseView[]
}

export function buildSpendingStats(
  categories: Category[],
  expenses: Expense[],
  referenceDate: string,
): SpendingStats {
  const totalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const rangeStart = addDays(referenceDate, -6)
  const spentLast7Days = expenses
    .filter((expense) => compareDateKeys(expense.date, rangeStart) >= 0 && compareDateKeys(expense.date, referenceDate) <= 0)
    .reduce((sum, expense) => sum + expense.amount, 0)

  const categoryStats = categories
    .map((category) => {
      const categoryExpenses = expenses.filter((expense) => expense.categoryId === category.id)
      const total = categoryExpenses.reduce((sum, expense) => sum + expense.amount, 0)

      return {
        id: category.id,
        name: category.name,
        kind: category.kind,
        total,
        count: categoryExpenses.length,
        share: totalSpent > 0 ? total / totalSpent : 0,
      }
    })
    .filter((entry) => entry.total > 0)
    .sort((left, right) => right.total - left.total)

  const spendingSplit = (['essential', 'optional', 'harmful'] as const).map((kind) => {
    const total = expenses
      .filter((expense) => expense.necessity === kind)
      .reduce((sum, expense) => sum + expense.amount, 0)

    return {
      kind,
      total,
      share: totalSpent > 0 ? total / totalSpent : 0,
    }
  })

  const categoryLookup = new Map(categories.map((category) => [category.id, category.name]))
  const recentExpenses = [...expenses]
    .sort((left, right) => compareDateKeys(right.date, left.date))
    .slice(0, 6)
    .map((expense) => ({
      ...expense,
      categoryName: categoryLookup.get(expense.categoryId) ?? 'Unknown',
    }))

  return {
    totalSpent,
    spentLast7Days,
    averageExpense: expenses.length > 0 ? totalSpent / expenses.length : 0,
    topCategory: categoryStats[0] ?? null,
    categoryStats,
    spendingSplit,
    recentExpenses,
  }
}
