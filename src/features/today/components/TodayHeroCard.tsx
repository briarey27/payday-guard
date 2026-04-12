import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatCurrency } from '@/shared/lib/format'

interface TodayHeroCardProps {
  currency: string
  snapshot: CalculationSnapshot
}

export function TodayHeroCard({ currency, snapshot }: TodayHeroCardProps) {
  const { t } = useI18n()

  function getDaysUntilIncomeCopy() {
    if (snapshot.nextIncomeDate === null) {
      return t('today.hero.noFutureIncome')
    }

    if (snapshot.daysUntilNextIncome === 0) {
      return t('today.hero.incomeToday')
    }

    if (snapshot.daysUntilNextIncome === 1) {
      return t('today.hero.oneDayUntilIncome')
    }

    return t('today.hero.daysUntilIncome', { count: snapshot.daysUntilNextIncome })
  }

  return (
    <article className="hero-card">
      <p className="hero-card__label">{t('today.hero.label')}</p>
      <p className="hero-card__value">{formatCurrency(snapshot.dailySafeToSpend, currency)}</p>
      <div className="hero-card__meta">
        <p>{getDaysUntilIncomeCopy()}</p>
        <p>{formatDateForDisplay(snapshot.nextIncomeDate ?? snapshot.boundaryDate)}</p>
      </div>
      <p className={`risk-pill risk-pill--${snapshot.riskLevel}`}>{t(`enum.riskLevel.${snapshot.riskLevel}`)}</p>
    </article>
  )
}
