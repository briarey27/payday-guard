import type { StatsOverviewViewModel } from '@/features/stats/stats-screen.types'
import { formatCurrency } from '@/shared/lib/format'

interface StatsOverviewCardProps {
  viewModel: StatsOverviewViewModel
}

export function StatsOverviewCard({ viewModel }: StatsOverviewCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Spending snapshot</p>
      <h3>What your logged spending looks like</h3>
      {!viewModel.hasSpendingHistory ? (
        <p>No spending history is available yet.</p>
      ) : (
        <div className="card-grid">
          <div className="card card--nested">
            <h3>Total spent</h3>
            <p>{formatCurrency(viewModel.totalSpent, viewModel.currency)}</p>
          </div>
          <div className="card card--nested">
            <h3>Last 7 days</h3>
            <p>{formatCurrency(viewModel.spentLast7Days, viewModel.currency)}</p>
          </div>
          <div className="card card--nested">
            <h3>Average expense</h3>
            <p>{formatCurrency(viewModel.averageExpense, viewModel.currency)}</p>
          </div>
          <div className="card card--nested">
            <h3>Top category</h3>
            <p>{viewModel.topCategoryName ?? 'None yet'}</p>
          </div>
        </div>
      )}
    </article>
  )
}
