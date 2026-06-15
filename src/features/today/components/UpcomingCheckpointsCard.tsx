import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { describeCheckpointDate } from '@/features/today/lib/today-screen-model'
import { formatAmount } from '@/shared/lib/format'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface UpcomingCheckpointsCardProps {
  i18n: TodayScreenController['i18n']
  upcomingCheckpoints: TodayScreenController['upcomingCheckpoints']
}

export function UpcomingCheckpointsCard({ i18n, upcomingCheckpoints }: UpcomingCheckpointsCardProps) {
  const { intlLocale, t } = i18n

  return (
    <article className="card">
      <Eyebrow>{t('today.upcoming.eyebrow')}</Eyebrow>
      {upcomingCheckpoints.length === 0 ? (
        <p>{t('today.upcoming.empty')}</p>
      ) : (
        <ul className={styles.plainList}>
          {upcomingCheckpoints.map((checkpoint) => (
            <li key={checkpoint.id}>
              <strong>{checkpoint.title}</strong>
              <span>{describeCheckpointDate(checkpoint, t, intlLocale)}</span>
              <span>{formatAmount(checkpoint.amount, intlLocale)}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
