import type { AffordabilityCheckResult } from '@/domain/engine/calculation-engine'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatCurrency } from '@/shared/lib/format'

interface TodayAffordabilityCardProps {
  affordabilityResult: AffordabilityCheckResult
  currency: string
}

export function TodayAffordabilityCard({ affordabilityResult, currency }: TodayAffordabilityCardProps) {
  const { localizeMessage, t } = useI18n()

  return (
    <article className={`card affordability-card affordability-card--${affordabilityResult.warningLevel}`}>
      <p className="eyebrow">{t('today.affordability.eyebrow')}</p>
      <h3>
        {affordabilityResult.isAffordable
          ? t('today.affordability.title.affordable')
          : t('today.affordability.title.unaffordable')}
      </h3>
      <p>{localizeMessage(affordabilityResult.explanation)}</p>
      <div className="card-grid">
        <div className="card card--nested">
          <h3>{t('today.affordability.newLimit')}</h3>
          <p>{formatCurrency(affordabilityResult.newDailySafeToSpend, currency)}</p>
        </div>
        <div className="card card--nested">
          <h3>{t('today.affordability.freeCashLeft')}</h3>
          <p>{formatCurrency(affordabilityResult.remainingFreeCash, currency)}</p>
        </div>
      </div>
    </article>
  )
}
