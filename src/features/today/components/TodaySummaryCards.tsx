import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'

import styles from '../TodayScreen.module.css'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface TodaySummaryCardsProps {
  i18n: TodayScreenController['i18n']
  snapshot: Snapshot
}

export function TodaySummaryCards({ i18n, snapshot }: TodaySummaryCardsProps) {
  const { intlLocale, t } = i18n

  return (
    <section className={styles.cardGrid}>
      <article className="card">
        <p className="eyebrow">{t('today.balance.eyebrow')}</p>
        <h3>{formatAmount(snapshot.currentBalance, intlLocale)}</h3>
        <p>{t('today.balance.confidence', { confidence: t(`enum.balanceConfidence.${snapshot.balanceConfidence}`) })}</p>
      </article>
      <article className="card">
        <p className="eyebrow">{t('today.protected.eyebrow')}</p>
        <h3>{formatAmount(snapshot.protectedAmount, intlLocale)}</h3>
        <p>{t('today.protected.minimumSurplus', { amount: formatAmount(snapshot.minProjectedSurplus, intlLocale) })}</p>
      </article>
    </section>
  )
}
