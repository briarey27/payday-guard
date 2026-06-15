import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface MonthlyShortfallAlertProps {
  i18n: TodayScreenController['i18n']
  summary: Snapshot['recurringMonthly']
}

export function MonthlyShortfallAlert({ i18n, summary }: MonthlyShortfallAlertProps) {
  const { intlLocale, t } = i18n

  if (summary.shortfall <= 0) {
    return null
  }

  return (
    <article className={styles.monthlyShortfallAlert}>
      <Eyebrow>{t('today.monthlyShortfall.eyebrow')}</Eyebrow>
      <h3>{t('today.monthlyShortfall.title', {
        amount: formatAmount(summary.shortfall, intlLocale),
      })}</h3>
      <p>{t('today.monthlyShortfall.body')}</p>
      <dl className={styles.monthlyShortfallNumbers}>
        <div>
          <dt>{t('today.monthlyShortfall.income')}</dt>
          <dd>{formatAmount(summary.incomeTotal, intlLocale)}</dd>
        </div>
        <div>
          <dt>{t('today.monthlyShortfall.payments')}</dt>
          <dd>{formatAmount(summary.outflowTotal + summary.targetReserveTotal, intlLocale)}</dd>
        </div>
      </dl>
    </article>
  )
}
