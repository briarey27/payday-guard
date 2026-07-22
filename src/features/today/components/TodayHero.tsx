import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { HeroPlanIssue } from '@/features/today/components/HeroPlanIssue'
import { getFinancialProtectionSummary } from '@/features/today/lib/today-screen-model'
import { formatAmount } from '@/shared/lib/format'
import { Badge, type BadgeTone } from '@/shared/ui/Badge'
import { Card } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface TodayHeroProps {
  calculationMode: 'simple' | 'detailed'
  i18n: TodayScreenController['i18n']
  planIssue: TodayScreenController['planIssue']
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

export function TodayHero({ calculationMode, i18n, planIssue, snapshot }: TodayHeroProps) {
  const { intlLocale, t } = i18n
  const financialProtection = getFinancialProtectionSummary(snapshot)
  const formattedRunwayMonths = financialProtection
    ? new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 }).format(financialProtection.runwayMonths)
    : null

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
        {formatAmount(
          calculationMode === 'detailed' ? snapshot.dailySafeToSpend : snapshot.dailySafeLimit,
          intlLocale,
        )}
      </Typography>
      <div className={styles.heroContextLine}>
        <Typography size="body" tone="inverse">
          {t(calculationMode === 'detailed' ? 'today.hero.remainingToday' : 'today.hero.dailyExpenses')}
        </Typography>
        {financialProtection && formattedRunwayMonths ? (
          <Typography
            aria-label={t('today.protection.runway', { months: formattedRunwayMonths })}
            as="span"
            size="body"
            tone="inverse"
            weight="semibold"
          >
            {t('today.protection.short', { months: formattedRunwayMonths })}
          </Typography>
        ) : null}
      </div>
      <HeroPlanIssue i18n={i18n} planIssue={planIssue} snapshot={snapshot} />
    </Card>
  )
}
