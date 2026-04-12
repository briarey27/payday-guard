import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'

interface TodayHeroCardProps {
  snapshot: CalculationSnapshot
}

export function TodayHeroCard({ snapshot }: TodayHeroCardProps) {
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
      <p className="hero-card__value">{formatAmount(snapshot.dailySafeToSpend)}</p>
      <div className="hero-card__meta">
        <p>{getDaysUntilIncomeCopy()}</p>
        <p>{formatDateForDisplay(snapshot.nextIncomeDate ?? snapshot.boundaryDate)}</p>
      </div>
    </article>
  )
}
