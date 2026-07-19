import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { describeCheckpointDate } from '@/features/today/lib/today-screen-model'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Card } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface UpcomingCheckpointsCardProps {
  i18n: TodayScreenController['i18n']
  isSaving: TodayScreenController['isSaving']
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

  return (
    <Card className={styles.upcomingCard} padding="md">
      <Typography caps size="caption" tone="muted" weight="semibold">{t('today.upcoming.eyebrow')}</Typography>
      {!checkpoint ? (
        <Typography>{t('today.upcoming.empty')}</Typography>
      ) : (
        (() => {
          const occurrenceDate = upcomingCheckpointActions.getOccurrenceDate(checkpoint)

          return (
            <div className={styles.upcomingMain}>
              <div>
                <Typography as="strong" truncate size="label" weight="semibold">{checkpoint.title}</Typography>
                <Typography as="span" size="caption" tone="muted">
                  {occurrenceDate
                    ? formatDateForDisplay(occurrenceDate, intlLocale)
                    : describeCheckpointDate(checkpoint, t, intlLocale)}
                </Typography>
              </div>
              <div className={styles.upcomingSide}>
                <Typography as="strong" numeric size="title" weight="semibold">
                  {checkpoint.effect === 'outflow' ? '−' : checkpoint.effect === 'inflow' ? '+' : ''}
                  {formatAmount(checkpoint.amount, intlLocale)}
                </Typography>
                <Typography as="span" size="caption" tone="success" weight="semibold">{t('today.upcoming.protected')}</Typography>
              </div>
            </div>
          )
        })()
      )}
    </Card>
  )
}
