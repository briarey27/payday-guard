import { useAppStore } from '@/app/state/app-store'
import { formatCurrency } from '@/shared/lib/format'
import { Screen } from '@/shared/ui/Screen'

export function StatsScreen() {
  const categories = useAppStore((state) => state.categories)
  const expenses = useAppStore((state) => state.expenses)
  const settings = useAppStore((state) => state.settings)

  const totals = categories
    .map((category) => {
      const total = expenses
        .filter((expense) => expense.categoryId === category.id)
        .reduce((sum, expense) => sum + expense.amount, 0)

      return { id: category.id, name: category.name, total }
    })
    .filter((entry) => entry.total > 0)
    .sort((left, right) => right.total - left.total)

  return (
    <Screen subtitle="Reporting" title="Category stats" aside={null}>
      <article className="card">
        <h3>Spending by category</h3>
        {settings === null || totals.length === 0 ? (
          <p>No spending history is available yet.</p>
        ) : (
          <ul className="list">
            {totals.map((entry) => (
              <li className="list__item" key={entry.id}>
                <span>{entry.name}</span>
                <span>{formatCurrency(entry.total, settings.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </Screen>
  )
}
