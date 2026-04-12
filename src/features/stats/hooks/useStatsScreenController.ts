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
import { useI18n } from '@/shared/i18n/useI18n'
import { todayKey } from '@/shared/lib/date'

export function useStatsScreenController(): StatsScreenController {
  const { translateCategoryName } = useI18n()
  const categories = useAppStore(appStoreSelectors.categories)
  const expenses = useAppStore(appStoreSelectors.expenses)
  const settings = useAppStore(appStoreSelectors.settings)

  const stats = useMemo(() => buildSpendingStats(categories, expenses, todayKey()), [categories, expenses])
  const categoryLookup = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories])

  const overview: StatsOverviewViewModel | null =
    settings === null
      ? null
      : {
          averageExpense: stats.averageExpense,
          currency: settings.currency,
          hasSpendingHistory: stats.categoryStats.length > 0,
          spentLast7Days: stats.spentLast7Days,
          topCategoryName:
            stats.topCategory && categoryLookup.get(stats.topCategory.id)
              ? translateCategoryName(categoryLookup.get(stats.topCategory.id)!)
              : stats.topCategory?.name ?? null,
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
          expenses: stats.recentExpenses.map((expense) => ({
            ...expense,
            categoryName: categoryLookup.get(expense.categoryId)
              ? translateCategoryName(categoryLookup.get(expense.categoryId)!)
              : expense.categoryName,
          })),
        }

  const categoriesViewModel: StatsCategoriesViewModel | null =
    settings === null
      ? null
      : {
        currency: settings.currency,
          entries: stats.categoryStats.map((entry) => ({
            ...entry,
            name: categoryLookup.get(entry.id) ? translateCategoryName(categoryLookup.get(entry.id)!) : entry.name,
          })),
        }

  return {
    categories: categoriesViewModel,
    isReady: overview !== null && split !== null && recentExpensesViewModel !== null && categoriesViewModel !== null,
    overview,
    recentExpenses: recentExpensesViewModel,
    split,
  }
}
