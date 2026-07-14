import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatDateForDisplay } from '@/shared/lib/date'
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
      <p className={styles.heroCardLabel}>{t('today.hero.label')}</p>
      <p className={styles.heroCardValue}>{formatAmount(snapshot.dailySafeLimit, intlLocale)}</p>
      <div className={styles.heroCardMeta}>
        <span>{t(`enum.planningMode.${snapshot.planningWindow.mode}`)}</span>
        <span>{t('today.hero.until', { date: formatDateForDisplay(snapshot.planningWindow.endDate, intlLocale) })}</span>
        <span>{t('today.hero.spendDays', { count: snapshot.divisor })}</span>
      </div>
      <span className={getRiskPillClassName(snapshot.riskLevel)}>{t(`enum.riskLevel.${snapshot.riskLevel}`)}</span>
    </article>
  )
}
