import { useMemo } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type {
  StatsCategoriesViewModel,
  StatsOverviewViewModel,
  StatsRecentExpensesViewModel,
  StatsScreenController,
  StatsSplitViewModel,
} from '@/features/stats/stats-screen.types'
import { buildSpendingStats } from '@/features/stats/stats-model'
import { todayKey } from '@/shared/lib/date'

export function useStatsScreenController(): StatsScreenController {
  const categories = useAppStore(appStoreSelectors.categories)
  const expenses = useAppStore(appStoreSelectors.expenses)
  const settings = useAppStore(appStoreSelectors.settings)

  const stats = useMemo(() => buildSpendingStats(categories, expenses, todayKey()), [categories, expenses])

  const overview: StatsOverviewViewModel | null =
    settings === null
      ? null
      : {
          averageExpense: stats.averageExpense,
          currency: settings.currency,
          hasSpendingHistory: stats.categoryStats.length > 0,
          spentLast7Days: stats.spentLast7Days,
          topCategoryName: stats.topCategory?.name ?? null,
          totalSpent: stats.totalSpent,
        }

  const split: StatsSplitViewModel | null =
    settings === null
      ? null
      : {
          currency: settings.currency,
          entries: stats.spendingSplit,
          hasSpendingHistory: stats.categoryStats.length > 0,
        }

  const recentExpensesViewModel: StatsRecentExpensesViewModel | null =
    settings === null
      ? null
      : {
          currency: settings.currency,
          expenses: stats.recentExpenses,
        }

  const categoriesViewModel: StatsCategoriesViewModel | null =
    settings === null
      ? null
      : {
          currency: settings.currency,
          entries: stats.categoryStats,
        }

  return {
    categories: categoriesViewModel,
    isReady: overview !== null && split !== null && recentExpensesViewModel !== null && categoriesViewModel !== null,
    overview,
    recentExpenses: recentExpensesViewModel,
    split,
  }
}
