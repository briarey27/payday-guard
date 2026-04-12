import { type FormEvent, useMemo } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import {
  type ManagedSettingsHookParams,
  readRulesDraft,
} from '@/features/settings/hooks/shared'
import { useI18n } from '@/shared/i18n/useI18n'

export function useSettingsRules({ runManagedAction, setNotice }: ManagedSettingsHookParams) {
  const { t } = useI18n()
  const settings = useAppStore(appStoreSelectors.settings)
  const updateSettings = useAppStore(appStoreSelectors.updateSettings)

  const settingsFormKey = useMemo(
    () =>
      settings
        ? [
            settings.currency,
            settings.locale,
            settings.theme,
            settings.roundingMode,
            settings.reserveBuffer,
            settings.forecastHorizonDays,
            settings.includeTodayInDivision,
            settings.lowDailyThreshold,
          ].join(':')
        : 'settings-loading',
    [settings],
  )

  async function handleSettingsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!settings) {
      setNotice(t('message.settingsNotLoaded'))
      return
    }

    const formData = new FormData(event.currentTarget)
    const draft = readRulesDraft(formData)

    if (!draft.currency) {
      setNotice(t('message.currencyRequired'))
      return
    }

    if (
      !Number.isFinite(draft.reserveBuffer) ||
      draft.reserveBuffer < 0 ||
      !Number.isFinite(draft.forecastHorizonDays) ||
      draft.forecastHorizonDays < 1 ||
      !Number.isFinite(draft.lowDailyThreshold) ||
      draft.lowDailyThreshold < 0
    ) {
      setNotice(t('message.settingsNumericInvalid'))
      return
    }

    await runManagedAction(
      'settings',
      () =>
        updateSettings({
          ...draft,
          theme: settings.theme,
        }),
      t('message.settingsSaved'),
    )
  }

  return {
    handleSettingsSubmit,
    settings,
    settingsFormKey,
  }
}
