import type { StatsRecentExpensesViewModel } from '@/features/stats/stats-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatCurrency } from '@/shared/lib/format'

interface StatsRecentExpensesCardProps {
  viewModel: StatsRecentExpensesViewModel
}

export function StatsRecentExpensesCard({ viewModel }: StatsRecentExpensesCardProps) {
  const { t } = useI18n()

  return (
    <article className="card">
      <p className="eyebrow">{t('stats.recent.eyebrow')}</p>
      <h3>{t('stats.recent.title')}</h3>
      {viewModel.expenses.length === 0 ? (
        <p>{t('stats.recent.empty')}</p>
      ) : (
        <ul className="list">
          {viewModel.expenses.map((expense) => (
            <li className="list__item" key={expense.id}>
              <span>
                {expense.categoryName} · {formatDateForDisplay(expense.date)}
              </span>
              <span>{formatCurrency(expense.amount, viewModel.currency)}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
