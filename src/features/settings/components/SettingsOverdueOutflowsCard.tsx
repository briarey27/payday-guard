import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { addDays, formatDateForDisplay, todayKey } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../SettingsScreen.module.css'

interface SettingsOverdueOutflowsCardProps {
  checkpointList: SettingsScreenController['checkpointList']
  i18n: SettingsScreenController['i18n']
}

export function SettingsOverdueOutflowsCard({ checkpointList, i18n }: SettingsOverdueOutflowsCardProps) {
  const { intlLocale, t } = i18n

  return (
    <article className="card">
      <Eyebrow>{t('settings.overdueOutflows')}</Eyebrow>
      {checkpointList.overdueOutflows.length === 0 ? (
        <p>{t('settings.noOverdue')}</p>
      ) : (
        <ul className={styles.plainList}>
          {checkpointList.overdueOutflows.map((checkpoint) => (
            <li key={checkpoint.id}>
              <strong>{checkpoint.title}</strong>
              <span>{checkpoint.date ? formatDateForDisplay(checkpoint.date, intlLocale) : t('common.noDate')}</span>
              <span>{formatAmount(checkpoint.amount, intlLocale)}</span>
              <Button variant="ghost" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'completed')}>{t('common.completed')}</Button>
              <Button variant="ghost" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'skipped')}>{t('common.skipped')}</Button>
              <Button variant="ghost" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'archived')}>{t('common.archived')}</Button>
              <div className={styles.inlineControls}>
                <TextInput
                  aria-label={`New date for ${checkpoint.title}`}
                  type="date"
                  value={checkpointList.rescheduleDates[checkpoint.id] ?? addDays(todayKey(), 1)}
                  onChange={(event) => checkpointList.setRescheduleDate(checkpoint.id, event.target.value)}
                />
                <Button variant="ghost" onClick={() => void checkpointList.rescheduleCheckpoint(checkpoint)}>{t('common.reschedule')}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
