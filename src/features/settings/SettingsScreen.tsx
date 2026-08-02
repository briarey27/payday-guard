import { accessStoreSelectors, useAccessStore } from '@/app/access/access-store'
import { SettingsAccessPanel } from '@/features/settings/components/SettingsAccessPanel'
import { SettingsBackupPanel } from '@/features/settings/components/SettingsBackupPanel'
import { SettingsDevAccessPanel } from '@/features/settings/components/SettingsDevAccessPanel'
import { SettingsFeedback } from '@/features/settings/components/SettingsFeedback'
import { SettingsPreferencesForm } from '@/features/settings/components/SettingsPreferencesForm'
import { SettingsResetPanel } from '@/features/settings/components/SettingsResetPanel'
import { SettingsRulesForm } from '@/features/settings/components/SettingsRulesForm'
import { useSettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Icon } from '@/shared/ui/Icon'
import { Stack } from '@/shared/ui/Stack'
import { Card, Surface } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'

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
  const capabilities = useAccessStore(accessStoreSelectors.capabilities)
  const { t } = controller.i18n

  if (!controller.settings) {
    return <Surface><Typography>{t('message.settingsNotLoaded')}</Typography></Surface>
  }

  if (onboarding) {
    return (
      <>
        <SettingsPreferencesForm
          i18n={controller.i18n}
          onboarding
          settingsForm={controller.settingsForm}
          showCalculationMode={capabilities.canUseDetailedTracking}
        />
        <SettingsFeedback
          dismissNotice={controller.dismissNotice}
          notice={null}
        />
      </>
    )
  }

  return (
    <Stack gap="md">
      <SettingsPreferencesForm
        i18n={controller.i18n}
        settingsForm={controller.settingsForm}
        showCalculationMode={capabilities.canUseDetailedTracking}
      />
      {import.meta.env.DEV ? <SettingsDevAccessPanel /> : null}
      <SettingsAccessPanel />
      {capabilities.canConfigureAdvancedRules ? (
        <Card padding="none" tone="soft">
          <details className={styles.advancedSettings}>
            <Typography as="summary" className={styles.advancedSummary}>
              <span className={styles.advancedSummaryCopy}>
                <Typography as="strong" weight="semibold">{t('settings.advanced.title')}</Typography>
                <Typography as="small" size="caption" tone="muted">{t('settings.advanced.description')}</Typography>
              </span>
              <Icon className={styles.advancedChevron} name="chevron-down" />
            </Typography>
            <SettingsRulesForm i18n={controller.i18n} settingsForm={controller.settingsForm} />
          </details>
        </Card>
      ) : null}
      <SettingsBackupPanel backup={controller.backup} i18n={controller.i18n} />
      <SettingsResetPanel i18n={controller.i18n} isSaving={controller.isSaving} reset={controller.reset} />
      <SettingsFeedback
        dismissNotice={controller.dismissNotice}
        notice={controller.notice}
      />
    </Stack>
  )
}
