import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { addDays, formatDateForDisplay, todayKey } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'

import styles from '../SettingsScreen.module.css'

interface SettingsOverdueOutflowsCardProps {
  checkpointList: SettingsScreenController['checkpointList']
  i18n: SettingsScreenController['i18n']
}

export function SettingsOverdueOutflowsCard({ checkpointList, i18n }: SettingsOverdueOutflowsCardProps) {
  const { intlLocale, t } = i18n

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.overdueOutflows')}</p>
      {checkpointList.overdueOutflows.length === 0 ? (
        <p>{t('settings.noOverdue')}</p>
      ) : (
        <ul className={styles.plainList}>
          {checkpointList.overdueOutflows.map((checkpoint) => (
            <li key={checkpoint.id}>
              <strong>{checkpoint.title}</strong>
              <span>{checkpoint.date ? formatDateForDisplay(checkpoint.date, intlLocale) : t('common.noDate')}</span>
              <span>{formatAmount(checkpoint.amount, intlLocale)}</span>
              <button className="ghost-button" type="button" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'completed')}>{t('common.completed')}</button>
              <button className="ghost-button" type="button" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'skipped')}>{t('common.skipped')}</button>
              <button className="ghost-button" type="button" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'archived')}>{t('common.archived')}</button>
              <div className={styles.inlineControls}>
                <input
                  aria-label={`New date for ${checkpoint.title}`}
                  type="date"
                  value={checkpointList.rescheduleDates[checkpoint.id] ?? addDays(todayKey(), 1)}
                  onChange={(event) => checkpointList.setRescheduleDate(checkpoint.id, event.target.value)}
                />
                <button className="ghost-button" type="button" onClick={() => void checkpointList.rescheduleCheckpoint(checkpoint)}>{t('common.reschedule')}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
