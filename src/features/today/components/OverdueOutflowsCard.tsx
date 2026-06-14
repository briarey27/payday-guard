import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { addDays, formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'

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
      <p className="eyebrow">{t('today.overdue.eyebrow')}</p>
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
              <button className="ghost-button" type="button" onClick={() => void reschedule.resolveCheckpoint(occurrence.source, 'completed')}>{t('common.completed')}</button>
              <button className="ghost-button" type="button" onClick={() => void reschedule.resolveCheckpoint(occurrence.source, 'skipped')}>{t('common.skipped')}</button>
              <button className="ghost-button" type="button" onClick={() => void reschedule.resolveCheckpoint(occurrence.source, 'archived')}>{t('common.archived')}</button>
            </div>
            <div className={styles.inlineControls}>
              <input
                aria-label={`New date for ${occurrence.title}`}
                type="date"
                value={reschedule.dates[occurrence.checkpointId] ?? addDays(today, 1)}
                onChange={(event) => reschedule.setDate(occurrence.checkpointId, event.target.value)}
              />
              <button className="ghost-button" type="button" onClick={() => void reschedule.rescheduleCheckpoint(occurrence.source)}>
                {t('common.reschedule')}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
}
