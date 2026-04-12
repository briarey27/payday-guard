import { StatsCategoriesCard } from '@/features/stats/components/StatsCategoriesCard'
import { StatsOverviewCard } from '@/features/stats/components/StatsOverviewCard'
import { StatsRecentExpensesCard } from '@/features/stats/components/StatsRecentExpensesCard'
import { StatsSplitCard } from '@/features/stats/components/StatsSplitCard'
import { useStatsScreenController } from '@/features/stats/hooks/useStatsScreenController'
import { useI18n } from '@/shared/i18n/useI18n'
import { Screen } from '@/shared/ui/Screen'
import { StatusCard } from '@/shared/ui/StatusCard'

export function StatsScreen() {
  const controller = useStatsScreenController()
  const { t } = useI18n()

  if (!controller.isReady || controller.overview === null || controller.split === null || controller.recentExpenses === null || controller.categories === null) {
    return (
      <Screen subtitle={t('screen.stats.subtitle')} title={t('screen.stats.title')} aside={null}>
        <StatusCard message={t('status.statsLoading')} />
      </Screen>
    )
  }

  return (
    <Screen subtitle={t('screen.stats.subtitle')} title={t('screen.stats.title')} aside={null}>
      <StatsOverviewCard viewModel={controller.overview} />

      <div className="card-grid">
        <StatsSplitCard viewModel={controller.split} />
        <StatsRecentExpensesCard viewModel={controller.recentExpenses} />
      </div>

      <StatsCategoriesCard viewModel={controller.categories} />
    </Screen>
  )
}
