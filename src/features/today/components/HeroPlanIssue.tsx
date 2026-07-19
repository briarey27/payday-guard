import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface HeroPlanIssueProps {
  i18n: TodayScreenController['i18n']
  planIssue: TodayScreenController['planIssue']
  snapshot: Snapshot
}

export function HeroPlanIssue({ i18n, planIssue, snapshot }: HeroPlanIssueProps) {
  const { intlLocale, localizeMessage, t } = i18n
  const fallbackReason = [...snapshot.dangerReasons, ...snapshot.warningReasons][0]
  const message = planIssue
    ? t(planIssue.title ? 'today.risk.specificShortfallForEvent' : 'today.risk.specificShortfall', {
        amount: formatAmount(planIssue.amount, intlLocale),
        date: formatDateForDisplay(planIssue.date, intlLocale),
        title: planIssue.title ?? '',
      })
    : fallbackReason
      ? localizeMessage(fallbackReason)
      : null

  if (!message) {
    return null
  }

  return (
    <div className={styles.heroPlanIssue}>
      <Typography as="span" visuallyHidden>{t('today.attention.eyebrow')}</Typography>
      <Typography as="p" size="caption" tone="inverse" weight="semibold">{message}</Typography>
    </div>
  )
}
