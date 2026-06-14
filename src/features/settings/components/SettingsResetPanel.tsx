import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'

import styles from '../SettingsScreen.module.css'

interface SettingsResetPanelProps {
  i18n: SettingsScreenController['i18n']
  isSaving: boolean
  reset: SettingsScreenController['reset']
}

export function SettingsResetPanel({ i18n, isSaving, reset }: SettingsResetPanelProps) {
  const { t } = i18n

  return (
    <article className={`card ${styles.formGrid}`}>
      <p className="eyebrow">{t('settings.reset.eyebrow')}</p>
      <h3>{t('settings.reset.title')}</h3>
      <p className={styles.mutedCopy}>{t('settings.reset.description')}</p>
      <button
        className="action-button action-button--danger"
        disabled={isSaving}
        type="button"
        onClick={() => void reset.resetAppData()}
      >
        {t('settings.reset.button')}
      </button>
    </article>
  )
}
