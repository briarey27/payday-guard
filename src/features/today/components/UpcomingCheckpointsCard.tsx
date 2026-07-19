import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { describeCheckpointDate } from '@/features/today/lib/today-screen-model'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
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

          return (
            <div className={styles.upcomingMain}>
              <div>
                <strong>{checkpoint.title}</strong>
                <span className={styles.upcomingDate}>
                  {occurrenceDate
                    ? formatDateForDisplay(occurrenceDate, intlLocale)
                    : describeCheckpointDate(checkpoint, t, intlLocale)}
                </span>
              </div>
              <div className={styles.upcomingSide}>
                <strong>
                  {checkpoint.effect === 'outflow' ? '−' : checkpoint.effect === 'inflow' ? '+' : ''}
                  {formatAmount(checkpoint.amount, intlLocale)}
                </strong>
                <span>{t('today.upcoming.protected')}</span>
              </div>
            </div>
          )
        })()
      )}
    </article>
  )
}
