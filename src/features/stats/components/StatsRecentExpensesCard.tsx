import type { StatsRecentExpensesViewModel } from '@/features/stats/stats-screen.types'
import { formatCurrency } from '@/shared/lib/format'

interface StatsRecentExpensesCardProps {
  viewModel: StatsRecentExpensesViewModel
}

export function StatsRecentExpensesCard({ viewModel }: StatsRecentExpensesCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Recent activity</p>
      <h3>Latest logged expenses</h3>
      {viewModel.expenses.length === 0 ? (
        <p>No expenses logged yet.</p>
      ) : (
        <ul className="list">
          {viewModel.expenses.map((expense) => (
            <li className="list__item" key={expense.id}>
              <span>
                {expense.categoryName} · {expense.date}
              </span>
              <span>{formatCurrency(expense.amount, viewModel.currency)}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
