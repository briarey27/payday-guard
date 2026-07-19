import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { describeCheckpointDate } from '@/features/today/lib/today-screen-model'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface UpcomingCheckpointsCardProps {
  i18n: TodayScreenController['i18n']
  isSaving: TodayScreenController['isSaving']
  upcomingCheckpointActions: TodayScreenController['upcomingCheckpointActions']
  upcomingCheckpoints: TodayScreenController['upcomingCheckpoints']
}

export function UpcomingCheckpointsCard({
  i18n,
  isSaving,
  upcomingCheckpointActions,
  upcomingCheckpoints,
}: UpcomingCheckpointsCardProps) {
  const { intlLocale, t } = i18n
  const checkpoint = upcomingCheckpoints[0]

  return (
    <article className={styles.upcomingCard}>
      <Eyebrow>{t('today.upcoming.eyebrow')}</Eyebrow>
      {!checkpoint ? (
        <p>{t('today.upcoming.empty')}</p>
      ) : (
        (() => {
          const occurrenceDate = upcomingCheckpointActions.getOccurrenceDate(checkpoint)
          const canPayNow = (
            checkpoint.effect === 'outflow' &&
            checkpoint.recurrence === 'monthly' &&
            occurrenceDate !== null
          )

          return (
            <div className={styles.upcomingMain}>
              <div>
                <strong>{checkpoint.title}</strong>
                <span className={styles.upcomingDate}>
                  {describeCheckpointDate(checkpoint, t, intlLocale)}
                  {occurrenceDate ? (
                    <> · {t('today.upcoming.nextOccurrence', {
                      date: formatDateForDisplay(occurrenceDate, intlLocale),
                    })}</>
                  ) : null}
                </span>
              </div>
              <div className={styles.upcomingSide}>
                <strong>
                  {checkpoint.effect === 'outflow' ? '−' : checkpoint.effect === 'inflow' ? '+' : ''}
                  {formatAmount(checkpoint.amount, intlLocale)}
                </strong>
                <span>{t('today.upcoming.protected')}</span>
              </div>
              {canPayNow ? (
                <Button
                  className={styles.upcomingPayNow}
                  disabled={isSaving}
                  variant="ghost"
                  onClick={() => void upcomingCheckpointActions.payNow(checkpoint)}
                >
                  {t('today.upcoming.payNow')}
                </Button>
              ) : null}
            </div>
          )
        })()
      )}
    </article>
  )
}
