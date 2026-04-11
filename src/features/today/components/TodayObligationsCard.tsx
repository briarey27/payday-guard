import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { formatCurrency } from '@/shared/lib/format'

interface TodayObligationsCardProps {
  currency: string
  snapshot: CalculationSnapshot
}

export function TodayObligationsCard({ currency, snapshot }: TodayObligationsCardProps) {
  return (
    <article className="card">
      <h3>Upcoming mandatory payments</h3>
      {snapshot.protectedObligations.length === 0 ? (
        <p>No protected obligations before the next income boundary.</p>
      ) : (
        <ul className="list">
          {snapshot.protectedObligations.map((obligation) => (
            <li className="list__item" key={obligation.id}>
              <span>{obligation.title}</span>
              <span>
                {obligation.dueDate} · {formatCurrency(obligation.amount, currency)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
