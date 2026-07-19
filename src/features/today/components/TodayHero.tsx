import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'

import styles from '../TodayScreen.module.css'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface TodayHeroProps {
  i18n: TodayScreenController['i18n']
  snapshot: Snapshot
}

function getRiskPillClassName(riskLevel: Snapshot['riskLevel']) {
  if (riskLevel === 'safe') {
    return `${styles.riskPill} ${styles.riskPillSafe}`
  }

  if (riskLevel === 'warning') {
    return `${styles.riskPill} ${styles.riskPillWarning}`
  }

  return `${styles.riskPill} ${styles.riskPillDanger}`
}

export function TodayHero({ i18n, snapshot }: TodayHeroProps) {
  const { intlLocale, t } = i18n

  return (
    <article className={styles.heroCard} data-guide-anchor="dashboard.safe-limit">
      <div className={styles.heroTopline}>
        <p className={styles.heroCardLabel}>{t('today.hero.label')}</p>
        <span className={getRiskPillClassName(snapshot.riskLevel)}>
          <span aria-hidden="true" className={styles.riskDot} />
          {t(`today.hero.state.${snapshot.riskLevel}`)}
        </span>
      </div>
      <p className={styles.heroCardValue}>{formatAmount(snapshot.dailySafeLimit, intlLocale)}</p>
      <p className={styles.heroHelper}>{t('today.hero.dailyExpenses')}</p>
      <div className={styles.heroCardMeta}>
        <div>
          <span>{t('today.hero.untilBoundary')}</span>
          <strong>{t('today.hero.days', { count: snapshot.planningWindow.daysUntilEnd })}</strong>
        </div>
        <div>
          <span>{t('today.protected.eyebrow')}</span>
          <strong>{formatAmount(snapshot.protectedAmount, intlLocale)}</strong>
        </div>
      </div>
    </article>
  )
}
