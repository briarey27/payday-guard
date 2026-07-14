import { SettingsBackupPanel } from '@/features/settings/components/SettingsBackupPanel'
import { SettingsFeedback } from '@/features/settings/components/SettingsFeedback'
import { SettingsPreferencesForm } from '@/features/settings/components/SettingsPreferencesForm'
import { SettingsResetPanel } from '@/features/settings/components/SettingsResetPanel'
import { SettingsRulesForm } from '@/features/settings/components/SettingsRulesForm'
import { SettingsSummaryCards } from '@/features/settings/components/SettingsSummaryCards'
import { useSettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'

export function SettingsScreen() {
  const controller = useSettingsScreenController()
  const { t } = controller.i18n

  if (!controller.settings) {
    return <div className="card">{t('message.settingsNotLoaded')}</div>
  }

  return (
    <>
      <SettingsSummaryCards i18n={controller.i18n} records={controller.records} />
      <SettingsPreferencesForm i18n={controller.i18n} settingsForm={controller.settingsForm} />
      <SettingsRulesForm i18n={controller.i18n} settingsForm={controller.settingsForm} />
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
