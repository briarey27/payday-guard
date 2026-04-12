import type { StatsCategoriesViewModel } from '@/features/stats/stats-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatCurrency, formatPercent } from '@/shared/lib/format'

interface StatsCategoriesCardProps {
  viewModel: StatsCategoriesViewModel
}

export function StatsCategoriesCard({ viewModel }: StatsCategoriesCardProps) {
  const { t } = useI18n()

  return (
    <article className="card">
      <p className="eyebrow">{t('stats.categories.eyebrow')}</p>
      <h3>{t('stats.categories.title')}</h3>
      {viewModel.entries.length === 0 ? (
        <p>{t('stats.categories.empty')}</p>
      ) : (
        <ul className="list">
          {viewModel.entries.map((entry) => (
            <li className="list__item list__item--stacked" key={entry.id}>
              <div className="stat-row">
                <span>
                  {entry.name} · {entry.count === 1
                    ? t('stats.categories.expenseCount', { count: entry.count })
                    : t('stats.categories.expenseCount_other', { count: entry.count })}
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
