import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatCurrency } from '@/shared/lib/format'

interface TodaySummaryCardsProps {
  currency: string
  snapshot: CalculationSnapshot
}

export function TodaySummaryCards({ currency, snapshot }: TodaySummaryCardsProps) {
  const { t } = useI18n()

  return (
    <div className="card-grid">
      <article className="card">
        <h3>{t('today.summary.freeCash')}</h3>
        <p>{formatCurrency(snapshot.freeCashBeforeNextIncome, currency)}</p>
      </article>
      <article className="card">
        <h3>{t('today.summary.protected')}</h3>
        <p>{formatCurrency(snapshot.protectedBeforeNextIncome, currency)}</p>
      </article>
      <article className="card">
        <h3>{t('today.summary.balance')}</h3>
        <p>{formatCurrency(snapshot.currentBalance, currency)}</p>
      </article>
      <article className="card">
        <h3>{t('today.summary.dailyPlan')}</h3>
        <p>
          {snapshot.divisor === 1
            ? t('today.summary.dailyPlanDays', {
                amount: formatCurrency(snapshot.dailySafeToSpend, currency),
                count: snapshot.divisor,
              })
            : t('today.summary.dailyPlanDays_other', {
                amount: formatCurrency(snapshot.dailySafeToSpend, currency),
                count: snapshot.divisor,
              })}
        </p>
      </article>
    </div>
  )
}
