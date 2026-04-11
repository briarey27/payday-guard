import type { AffordabilityCheckResult } from '@/domain/engine/calculation-engine'
import { formatCurrency } from '@/shared/lib/format'

interface TodayAffordabilityCardProps {
  affordabilityResult: AffordabilityCheckResult
  currency: string
}

export function TodayAffordabilityCard({ affordabilityResult, currency }: TodayAffordabilityCardProps) {
  return (
    <article className={`card affordability-card affordability-card--${affordabilityResult.warningLevel}`}>
      <p className="eyebrow">Purchase check</p>
      <h3>{affordabilityResult.isAffordable ? 'Yes, but stay inside the new limit.' : 'No, this breaks the plan.'}</h3>
      <p>{affordabilityResult.explanation}</p>
      <div className="card-grid">
        <div className="card card--nested">
          <h3>New daily limit</h3>
          <p>{formatCurrency(affordabilityResult.newDailySafeToSpend, currency)}</p>
        </div>
        <div className="card card--nested">
          <h3>Free cash left</h3>
          <p>{formatCurrency(affordabilityResult.remainingFreeCash, currency)}</p>
        </div>
      </div>
    </article>
  )
}
