import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { describeCheckpointDate } from '@/features/settings/lib/settings-screen-model'
import { addDays, todayKey } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'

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
      <p className="eyebrow">{t('settings.planningCheckpoints')}</p>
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
              {checkpoint.status === 'planned' ? (
                <div className={styles.actionRow}>
                  <button className="ghost-button" type="button" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'completed')}>{t('common.completed')}</button>
                  <button className="ghost-button" type="button" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'skipped')}>{t('common.skipped')}</button>
                  <button className="ghost-button" type="button" onClick={() => void checkpointList.resolveCheckpoint(checkpoint, 'archived')}>{t('common.archived')}</button>
                </div>
              ) : null}
              {checkpoint.status === 'planned' ? (
                <div className={styles.inlineControls}>
                  <input
                    aria-label={`New planning date for ${checkpoint.title}`}
                    type="date"
                    value={checkpointList.rescheduleDates[checkpoint.id] ?? addDays(todayKey(), 1)}
                    onChange={(event) => checkpointList.setRescheduleDate(checkpoint.id, event.target.value)}
                  />
                  <button className="ghost-button" type="button" onClick={() => void checkpointList.rescheduleCheckpoint(checkpoint)}>{t('common.reschedule')}</button>
                </div>
              ) : null}
              <button className="ghost-button" type="button" onClick={() => void checkpointList.deleteCheckpoint(checkpoint)}>{t('common.delete')}</button>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
