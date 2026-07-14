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

  return (
    <article className="card">
      <Eyebrow>{t('today.upcoming.eyebrow')}</Eyebrow>
      {upcomingCheckpoints.length === 0 ? (
        <p>{t('today.upcoming.empty')}</p>
      ) : (
        <ul className={styles.plainList}>
          {upcomingCheckpoints.map((checkpoint) => {
            const occurrenceDate = upcomingCheckpointActions.getOccurrenceDate(checkpoint)
            const canPayNow = (
              checkpoint.effect === 'outflow' &&
              checkpoint.recurrence === 'monthly' &&
              occurrenceDate !== null
            )

            return (
              <li key={checkpoint.id}>
                <strong>{checkpoint.title}</strong>
                <span>{describeCheckpointDate(checkpoint, t, intlLocale)}</span>
                {occurrenceDate ? (
                  <span>
                    {t('today.upcoming.nextOccurrence', {
                      date: formatDateForDisplay(occurrenceDate, intlLocale),
                    })}
                  </span>
                ) : null}
                <span>{formatAmount(checkpoint.amount, intlLocale)}</span>
                {canPayNow ? (
                  <Button
                    disabled={isSaving}
                    variant="secondary"
                    onClick={() => void upcomingCheckpointActions.payNow(checkpoint)}
                  >
                    {t('today.upcoming.payNow')}
                  </Button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}
