import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatCurrency } from '@/shared/lib/format'

interface TodayObligationsCardProps {
  currency: string
  snapshot: CalculationSnapshot
}

export function TodayObligationsCard({ currency, snapshot }: TodayObligationsCardProps) {
  const { t } = useI18n()

  return (
    <article className="card">
      <h3>{t('today.obligations.title')}</h3>
      {snapshot.protectedObligations.length === 0 ? (
        <p>{t('today.obligations.empty')}</p>
      ) : (
        <ul className="list">
          {snapshot.protectedObligations.map((obligation) => (
            <li className="list__item" key={obligation.id}>
              <span>{obligation.title}</span>
              <span>
                {formatDateForDisplay(obligation.dueDate)} · {formatCurrency(obligation.amount, currency)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
