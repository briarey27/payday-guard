import type { StatsSplitViewModel } from '@/features/stats/stats-screen.types'
import { formatCurrency, formatPercent } from '@/shared/lib/format'

function kindLabel(kind: 'essential' | 'optional' | 'harmful') {
  if (kind === 'essential') {
    return 'Essential'
  }

  if (kind === 'optional') {
    return 'Optional'
  }

  return 'Harmful'
}

interface StatsSplitCardProps {
  viewModel: StatsSplitViewModel
}

export function StatsSplitCard({ viewModel }: StatsSplitCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Split</p>
      <h3>By necessity</h3>
      {!viewModel.hasSpendingHistory ? (
        <p>Log a few expenses to see the split.</p>
      ) : (
        <ul className="list">
          {viewModel.entries.map((entry) => (
            <li className="list__item list__item--stacked" key={entry.kind}>
              <div className="stat-row">
                <span>{kindLabel(entry.kind)}</span>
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
