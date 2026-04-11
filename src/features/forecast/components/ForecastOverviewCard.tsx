import type { ForecastOverviewViewModel } from '@/features/forecast/forecast-screen.types'
import { formatCurrency } from '@/shared/lib/format'

interface ForecastOverviewCardProps {
  viewModel: ForecastOverviewViewModel
}

export function ForecastOverviewCard({ viewModel }: ForecastOverviewCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Forecast window</p>
      <h3>What the next stretch looks like</h3>
      <div className="card-grid">
        <div className="card card--nested">
          <h3>Boundary</h3>
          <p>{viewModel.boundaryDate}</p>
        </div>
        <div className="card card--nested">
          <h3>Lowest balance</h3>
          <p>{formatCurrency(viewModel.summary.lowestBalance, viewModel.currency)}</p>
          <p className="muted-copy">{viewModel.summary.lowestBalanceDate}</p>
        </div>
        <div className="card card--nested">
          <h3>Projected income</h3>
          <p>{formatCurrency(viewModel.summary.totalProjectedIncome, viewModel.currency)}</p>
        </div>
        <div className="card card--nested">
          <h3>First negative day</h3>
          <p>{viewModel.summary.firstNegativeDate ?? 'None in forecast'}</p>
        </div>
      </div>
    </article>
  )
}
