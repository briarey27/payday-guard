import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { formatCurrency } from '@/shared/lib/format'

function getDaysUntilIncomeCopy(snapshot: CalculationSnapshot) {
  if (snapshot.nextIncomeDate === null) {
    return 'No future income scheduled'
  }

  if (snapshot.daysUntilNextIncome === 0) {
    return 'Income expected today'
  }

  if (snapshot.daysUntilNextIncome === 1) {
    return '1 day until next income'
  }

  return `${snapshot.daysUntilNextIncome} days until next income`
}

interface TodayHeroCardProps {
  currency: string
  snapshot: CalculationSnapshot
}

export function TodayHeroCard({ currency, snapshot }: TodayHeroCardProps) {
  return (
    <article className="hero-card">
      <p className="hero-card__label">Safe to spend today</p>
      <p className="hero-card__value">{formatCurrency(snapshot.dailySafeToSpend, currency)}</p>
      <div className="hero-card__meta">
        <p>{getDaysUntilIncomeCopy(snapshot)}</p>
        <p>{snapshot.nextIncomeDate ?? snapshot.boundaryDate}</p>
      </div>
      <p className={`risk-pill risk-pill--${snapshot.riskLevel}`}>{snapshot.riskLevel}</p>
    </article>
  )
}
