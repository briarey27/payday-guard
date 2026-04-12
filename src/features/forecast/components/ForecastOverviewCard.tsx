import type { ForecastOverviewViewModel } from '@/features/forecast/forecast-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatCurrency } from '@/shared/lib/format'

interface ForecastOverviewCardProps {
  viewModel: ForecastOverviewViewModel
}

export function ForecastOverviewCard({ viewModel }: ForecastOverviewCardProps) {
  const { t } = useI18n()

  return (
    <article className="card">
      <p className="eyebrow">{t('forecast.overview.eyebrow')}</p>
      <h3>{t('forecast.overview.title')}</h3>
      <div className="card-grid">
        <div className="card card--nested">
          <h3>{t('forecast.overview.boundary')}</h3>
          <p>{formatDateForDisplay(viewModel.boundaryDate)}</p>
        </div>
        <div className="card card--nested">
          <h3>{t('forecast.overview.lowestBalance')}</h3>
          <p>{formatCurrency(viewModel.summary.lowestBalance, viewModel.currency)}</p>
          <p className="muted-copy">{formatDateForDisplay(viewModel.summary.lowestBalanceDate)}</p>
        </div>
        <div className="card card--nested">
          <h3>{t('forecast.overview.projectedIncome')}</h3>
          <p>{formatCurrency(viewModel.summary.totalProjectedIncome, viewModel.currency)}</p>
        </div>
        <div className="card card--nested">
          <h3>{t('forecast.overview.firstNegative')}</h3>
          <p>{viewModel.summary.firstNegativeDate ? formatDateForDisplay(viewModel.summary.firstNegativeDate) : t('forecast.overview.noneInForecast')}</p>
        </div>
      </div>
    </article>
  )
}
