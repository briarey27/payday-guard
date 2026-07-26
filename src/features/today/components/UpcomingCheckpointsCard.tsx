import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { describeCheckpointDate } from '@/features/today/lib/today-screen-model'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Card } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface UpcomingCheckpointsCardProps {
  i18n: TodayScreenController['i18n']
  upcomingCheckpointActions: TodayScreenController['upcomingCheckpointActions']
  upcomingCheckpoints: TodayScreenController['upcomingCheckpoints']
}

export function UpcomingCheckpointsCard({
  i18n,
  upcomingCheckpointActions,
  upcomingCheckpoints,
}: UpcomingCheckpointsCardProps) {
  const { intlLocale, t } = i18n
  const checkpoint = upcomingCheckpoints[0]
  const occurrenceDate = checkpoint
    ? upcomingCheckpointActions.getOccurrenceDate(checkpoint)
    : null
  const dateLabel = checkpoint
    ? occurrenceDate
      ? formatDateForDisplay(occurrenceDate, intlLocale)
      : describeCheckpointDate(checkpoint, t, intlLocale)
    : null

  return (
    <Card className={styles.upcomingCard}>
      <div className={styles.upcomingRow}>
        <Typography caps size="caption" tone="muted" weight="semibold">
          {t('today.upcoming.eyebrow')}
        </Typography>
        {dateLabel ? (
          <Typography align="end" as="span" numeric size="caption" tone="muted">
            {dateLabel}
          </Typography>
        ) : null}
      </div>
      {!checkpoint ? (
        <Typography size="label">{t('today.upcoming.empty')}</Typography>
      ) : (
        <div className={styles.upcomingRow}>
          <Typography as="strong" truncate size="label" weight="bold">
            {checkpoint.title}
          </Typography>
          <Typography align="end" as="strong" numeric size="label" weight="bold">
            {checkpoint.effect === 'outflow' ? '−' : checkpoint.effect === 'inflow' ? '+' : ''}
            {formatAmount(checkpoint.amount, intlLocale)}
          </Typography>
        </div>
      )}
    </Card>
  )
}
