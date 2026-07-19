import { SettingsBackupPanel } from '@/features/settings/components/SettingsBackupPanel'
import { SettingsFeedback } from '@/features/settings/components/SettingsFeedback'
import { SettingsPreferencesForm } from '@/features/settings/components/SettingsPreferencesForm'
import { SettingsResetPanel } from '@/features/settings/components/SettingsResetPanel'
import { SettingsRulesForm } from '@/features/settings/components/SettingsRulesForm'
import { SettingsSummaryCards } from '@/features/settings/components/SettingsSummaryCards'
import { useSettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'

import styles from './SettingsScreen.module.css'

interface SettingsScreenProps {
  onboarding?: boolean
  onPreferencesSaved?: () => Promise<void> | void
}

export function SettingsScreen({
  onboarding = false,
  onPreferencesSaved,
}: SettingsScreenProps) {
  const controller = useSettingsScreenController({ onPreferencesSaved })
  const { t } = controller.i18n

  if (!controller.settings) {
    return <div className="card">{t('message.settingsNotLoaded')}</div>
  }

  if (onboarding) {
    return (
      <>
        <SettingsPreferencesForm
          i18n={controller.i18n}
          onboarding
          settingsForm={controller.settingsForm}
        />
        <SettingsFeedback
          actionErrorMessage={controller.actionErrorMessage}
          i18n={controller.i18n}
          notice={null}
        />
      </>
    )
  }

  return (
    <>
      <SettingsSummaryCards i18n={controller.i18n} records={controller.records} />
      <SettingsPreferencesForm i18n={controller.i18n} settingsForm={controller.settingsForm} />
      <details className={`card ${styles.advancedSettings}`}>
        <summary className={styles.advancedSummary}>
          <span className={styles.advancedSummaryCopy}>
            <strong>{t('settings.advanced.title')}</strong>
            <small>{t('settings.advanced.description')}</small>
          </span>
          <svg aria-hidden="true" className={styles.advancedChevron} fill="none" viewBox="0 0 24 24">
            <path d="m7 10 5 5 5-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          </svg>
        </summary>
        <SettingsRulesForm i18n={controller.i18n} settingsForm={controller.settingsForm} />
      </details>
      <SettingsBackupPanel backup={controller.backup} i18n={controller.i18n} />
      <SettingsResetPanel i18n={controller.i18n} isSaving={controller.isSaving} reset={controller.reset} />
      <SettingsFeedback
        actionErrorMessage={controller.actionErrorMessage}
        i18n={controller.i18n}
        notice={controller.notice}
      />
    </>
  )
}
