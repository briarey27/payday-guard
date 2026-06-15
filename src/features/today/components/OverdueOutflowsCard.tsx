import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { addDays, formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface OverdueOutflowsCardProps {
  i18n: TodayScreenController['i18n']
  reschedule: TodayScreenController['reschedule']
  snapshot: Snapshot
  today: TodayScreenController['today']
}

export function OverdueOutflowsCard({ i18n, reschedule, snapshot, today }: OverdueOutflowsCardProps) {
  const { intlLocale, t } = i18n

  if (snapshot.overduePlannedOutflows.length === 0) {
    return null
  }

  return (
    <article className="card">
      <Eyebrow>{t('today.overdue.eyebrow')}</Eyebrow>
      <h3>{t('today.overdue.title')}</h3>
      <ul className={styles.plainList}>
        {snapshot.overduePlannedOutflows.map((occurrence) => (
          <li key={occurrence.id}>
            <strong>{occurrence.title}</strong>
            <span>{t('today.overdue.amountLine', {
              amount: formatAmount(occurrence.amount, intlLocale),
              date: formatDateForDisplay(occurrence.date, intlLocale),
            })}</span>
            <div className={styles.actionRow}>
              <Button variant="ghost" onClick={() => void reschedule.resolveCheckpoint(occurrence.source, 'completed')}>{t('common.completed')}</Button>
              <Button variant="ghost" onClick={() => void reschedule.resolveCheckpoint(occurrence.source, 'skipped')}>{t('common.skipped')}</Button>
              <Button variant="ghost" onClick={() => void reschedule.resolveCheckpoint(occurrence.source, 'archived')}>{t('common.archived')}</Button>
            </div>
            <div className={styles.inlineControls}>
              <TextInput
                aria-label={`New date for ${occurrence.title}`}
                type="date"
                value={reschedule.dates[occurrence.checkpointId] ?? addDays(today, 1)}
                onChange={(event) => reschedule.setDate(occurrence.checkpointId, event.target.value)}
              />
              <Button variant="ghost" onClick={() => void reschedule.rescheduleCheckpoint(occurrence.source)}>
                {t('common.reschedule')}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
}
