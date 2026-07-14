import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { describeCheckpointDate } from '@/features/settings/lib/settings-screen-model'
import { addDays, formatDateForDisplay, todayKey } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../SettingsScreen.module.css'

type Settings = NonNullable<SettingsScreenController['settings']>

interface SettingsCheckpointsCardProps {
  checkpointList: SettingsScreenController['checkpointList']
  i18n: SettingsScreenController['i18n']
  settings: Settings
}

export function SettingsCheckpointsCard({ checkpointList, i18n, settings }: SettingsCheckpointsCardProps) {
  const { intlLocale, t } = i18n

  return (
    <article className="card">
      <Eyebrow>{t('settings.planningCheckpoints')}</Eyebrow>
      {checkpointList.sortedCheckpoints.length === 0 ? (
        <p>{t('settings.noCheckpoints')}</p>
      ) : (
        <ul className={styles.plainList}>
          {checkpointList.sortedCheckpoints.map((checkpoint) => (
            <li key={checkpoint.id}>
              <strong>{checkpoint.title}</strong>
              <span>
                {describeCheckpointDate(checkpoint, t, intlLocale)}
                {' · '}
                {t(`enum.effect.${checkpoint.effect}`)}
                {' · '}
                {t(`enum.status.${checkpoint.status}`)}
                {settings.activePlanningTargetId === checkpoint.id ? ` · ${t('settings.activeTargetSuffix')}` : ''}
              </span>
              <span>{formatAmount(checkpoint.amount, intlLocale)}</span>
              {checkpoint.recurrence === 'monthly' && checkpoint.status === 'planned' ? (
                <span>
                  {t('settings.nextOccurrence', {
                    date: formatDateForDisplay(
                      checkpointList.getNextOccurrenceDate(checkpoint) ?? '',
                      intlLocale,
                    ),
                  })}
                </span>
              ) : null}
              {checkpoint.status === 'planned' && checkpoint.recurrence === 'none' ? (
                <div className={styles.actionRow}>
                  <Button variant="ghost" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'completed')}>{t('common.completed')}</Button>
                  <Button variant="ghost" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'skipped')}>{t('common.skipped')}</Button>
                  <Button variant="ghost" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'archived')}>{t('common.archived')}</Button>
                </div>
              ) : null}
              {checkpoint.status === 'planned' ? (
                <div className={styles.inlineControls}>
                  <TextInput
                    aria-label={`New planning date for ${checkpoint.title}`}
                    type="date"
                    value={checkpointList.rescheduleDates[checkpoint.id] ?? addDays(todayKey(), 1)}
                    onChange={(event) => checkpointList.setRescheduleDate(checkpoint.id, event.target.value)}
                  />
                  <Button variant="ghost" onClick={() => void checkpointList.rescheduleCheckpoint(checkpoint)}>{t('common.reschedule')}</Button>
                </div>
              ) : null}
              <Button variant="ghost" onClick={() => void checkpointList.deleteCheckpoint(checkpoint)}>{t('common.delete')}</Button>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
