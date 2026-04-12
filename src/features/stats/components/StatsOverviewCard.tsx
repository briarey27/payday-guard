import type { StatsOverviewViewModel } from '@/features/stats/stats-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatCurrency } from '@/shared/lib/format'

interface StatsOverviewCardProps {
  viewModel: StatsOverviewViewModel
}

export function StatsOverviewCard({ viewModel }: StatsOverviewCardProps) {
  const { t } = useI18n()

  return (
    <article className="card">
      <p className="eyebrow">{t('stats.overview.eyebrow')}</p>
      <h3>{t('stats.overview.title')}</h3>
      {!viewModel.hasSpendingHistory ? (
        <p>{t('stats.overview.empty')}</p>
      ) : (
        <div className="card-grid">
          <div className="card card--nested">
            <h3>{t('stats.overview.totalSpent')}</h3>
            <p>{formatCurrency(viewModel.totalSpent, viewModel.currency)}</p>
          </div>
          <div className="card card--nested">
            <h3>{t('stats.overview.last7Days')}</h3>
            <p>{formatCurrency(viewModel.spentLast7Days, viewModel.currency)}</p>
          </div>
          <div className="card card--nested">
            <h3>{t('stats.overview.averageExpense')}</h3>
            <p>{formatCurrency(viewModel.averageExpense, viewModel.currency)}</p>
          </div>
          <div className="card card--nested">
            <h3>{t('stats.overview.topCategory')}</h3>
            <p>{viewModel.topCategoryName ?? t('common.noneYet')}</p>
          </div>
        </div>
      )}
    </article>
  )
}
