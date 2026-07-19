import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'
import { Badge, type BadgeTone } from '@/shared/ui/Badge'
import { Card } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface TodayHeroProps {
  i18n: TodayScreenController['i18n']
  snapshot: Snapshot
}

function getRiskTone(riskLevel: Snapshot['riskLevel']): BadgeTone {
  if (riskLevel === 'safe') {
    return 'accent'
  }

  if (riskLevel === 'warning') {
    return 'warning'
  }

  return 'danger'
}

export function TodayHero({ i18n, snapshot }: TodayHeroProps) {
  const { intlLocale, t } = i18n

  return (
    <Card className={styles.heroCard} data-guide-anchor="dashboard.safe-limit" elevation="none" padding="md">
      <div className={styles.heroTopline}>
        <Typography caps size="caption" tone="inverse" weight="semibold">{t('today.hero.label')}</Typography>
        <Badge dot size="sm" tone={getRiskTone(snapshot.riskLevel)}>
          <Typography as="span" className={styles.inheritText} size="caption" weight="semibold">
            {t(`today.hero.state.${snapshot.riskLevel}`)}
          </Typography>
        </Badge>
      </div>
      <Typography className={styles.heroValue} numeric size="display" tone="inverse" weight="bold">
        {formatAmount(snapshot.dailySafeLimit, intlLocale)}
      </Typography>
      <Typography size="body" tone="inverse">{t('today.hero.dailyExpenses')}</Typography>
      <div className={styles.heroCardMeta}>
        <div>
          <Typography as="span" size="caption" tone="inverse">{t('today.hero.untilBoundary')}</Typography>
          <Typography as="strong" size="body" tone="inverse" weight="semibold">
            {t('today.hero.days', { count: snapshot.planningWindow.daysUntilEnd })}
          </Typography>
        </div>
        <div>
          <Typography as="span" size="caption" tone="inverse">{t('today.protected.eyebrow')}</Typography>
          <Typography as="strong" numeric size="body" tone="inverse" weight="semibold">
            {formatAmount(snapshot.protectedAmount, intlLocale)}
          </Typography>
        </div>
      </div>
    </Card>
  )
}
