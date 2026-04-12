import type { AffordabilityCheckResult } from '@/domain/engine/calculation-engine'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatAmount } from '@/shared/lib/format'

interface TodayAffordabilityCardProps {
  affordabilityResult: AffordabilityCheckResult
}

export function TodayAffordabilityCard({ affordabilityResult }: TodayAffordabilityCardProps) {
  const { localizeMessage, t } = useI18n()
  const explanation = localizeMessage(affordabilityResult.explanation)

  return (
    <article className={`card affordability-card affordability-card--${affordabilityResult.warningLevel}`}>
      <h3>
        {affordabilityResult.isAffordable
          ? t('today.affordability.title.affordable')
          : t('today.affordability.title.unaffordable')}
      </h3>
      {affordabilityResult.isAffordable ? null : <p className="muted-copy">{explanation}</p>}
      <div className="card-grid">
        <div className="card card--nested">
          <h3>{t('today.affordability.newLimit')}</h3>
          <p>{formatAmount(affordabilityResult.newDailySafeToSpend)}</p>
        </div>
        <div className="card card--nested">
          <h3>{t('today.affordability.freeCashLeft')}</h3>
          <p>{formatAmount(affordabilityResult.remainingFreeCash)}</p>
        </div>
      </div>
    </article>
  )
}
