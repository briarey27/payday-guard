import { Link } from 'react-router-dom'

import { Screen } from '@/shared/ui/Screen'
import { SettingsBackupPanel } from '@/features/settings/components/SettingsBackupPanel'
import { SettingsCheckpointsCard } from '@/features/settings/components/SettingsCheckpointsCard'
import { SettingsFeedback } from '@/features/settings/components/SettingsFeedback'
import { SettingsOverdueOutflowsCard } from '@/features/settings/components/SettingsOverdueOutflowsCard'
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
    <Screen
      title={t('screen.settings.title')}
      subtitle={t('screen.settings.subtitle')}
      aside={<Link className="ghost-button" to="/">{t('nav.today')}</Link>}
    >
      <SettingsSummaryCards i18n={controller.i18n} records={controller.records} />
      <SettingsRulesForm i18n={controller.i18n} settingsForm={controller.settingsForm} />
      <SettingsCheckpointsCard
        checkpointList={controller.checkpointList}
        i18n={controller.i18n}
        settings={controller.settings}
      />
      <SettingsOverdueOutflowsCard checkpointList={controller.checkpointList} i18n={controller.i18n} />
      <SettingsBackupPanel backup={controller.backup} i18n={controller.i18n} />
      <SettingsResetPanel i18n={controller.i18n} isSaving={controller.isSaving} reset={controller.reset} />
      <SettingsFeedback
        actionErrorMessage={controller.actionErrorMessage}
        i18n={controller.i18n}
        notice={controller.notice}
      />
    </Screen>
  )
}
