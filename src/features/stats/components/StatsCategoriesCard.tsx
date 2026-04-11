import type { StatsCategoriesViewModel } from '@/features/stats/stats-screen.types'
import { formatCurrency, formatPercent } from '@/shared/lib/format'

interface StatsCategoriesCardProps {
  viewModel: StatsCategoriesViewModel
}

export function StatsCategoriesCard({ viewModel }: StatsCategoriesCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Categories</p>
      <h3>Where the money went</h3>
      {viewModel.entries.length === 0 ? (
        <p>No category totals yet.</p>
      ) : (
        <ul className="list">
          {viewModel.entries.map((entry) => (
            <li className="list__item list__item--stacked" key={entry.id}>
              <div className="stat-row">
                <span>
                  {entry.name} · {entry.count} expense{entry.count === 1 ? '' : 's'}
                </span>
                <span>
                  {formatCurrency(entry.total, viewModel.currency)} · {formatPercent(entry.share * 100)}
                </span>
              </div>
              <div className="stat-bar">
                <span className={`stat-bar__fill stat-bar__fill--${entry.kind}`} style={{ width: `${Math.max(entry.share * 100, 4)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
