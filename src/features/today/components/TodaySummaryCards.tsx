import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { formatCurrency } from '@/shared/lib/format'

interface TodaySummaryCardsProps {
  currency: string
  snapshot: CalculationSnapshot
}

export function TodaySummaryCards({ currency, snapshot }: TodaySummaryCardsProps) {
  return (
    <div className="card-grid">
      <article className="card">
        <h3>Free cash in this window</h3>
        <p>{formatCurrency(snapshot.freeCashBeforeNextIncome, currency)}</p>
      </article>
      <article className="card">
        <h3>Protected money</h3>
        <p>{formatCurrency(snapshot.protectedBeforeNextIncome, currency)}</p>
      </article>
      <article className="card">
        <h3>Current balance</h3>
        <p>{formatCurrency(snapshot.currentBalance, currency)}</p>
      </article>
      <article className="card">
        <h3>Daily plan</h3>
        <p>
          {formatCurrency(snapshot.dailySafeToSpend, currency)} for each of the next {snapshot.divisor} day
          {snapshot.divisor === 1 ? '' : 's'}
        </p>
      </article>
    </div>
  )
}
