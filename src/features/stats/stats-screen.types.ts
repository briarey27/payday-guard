import type { CategoryStat, RecentExpenseView, SpendingSplitEntry } from '@/features/stats/stats-model'

export interface StatsOverviewViewModel {
  averageExpense: number
  currency: string
  hasSpendingHistory: boolean
  spentLast7Days: number
  topCategoryName: string | null
  totalSpent: number
}

export interface StatsSplitViewModel {
  currency: string
  entries: SpendingSplitEntry[]
  hasSpendingHistory: boolean
}

export interface StatsRecentExpensesViewModel {
  currency: string
  expenses: RecentExpenseView[]
}

export interface StatsCategoriesViewModel {
  currency: string
  entries: CategoryStat[]
}

export interface StatsScreenController {
  categories: StatsCategoriesViewModel | null
  isReady: boolean
  overview: StatsOverviewViewModel | null
  recentExpenses: StatsRecentExpensesViewModel | null
  split: StatsSplitViewModel | null
}
