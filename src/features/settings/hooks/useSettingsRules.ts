import { type FormEvent, useMemo } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import {
  type ManagedSettingsHookParams,
  readRulesDraft,
} from '@/features/settings/hooks/shared'

export function useSettingsRules({ runManagedAction, setNotice }: ManagedSettingsHookParams) {
  const settings = useAppStore(appStoreSelectors.settings)
  const updateSettings = useAppStore(appStoreSelectors.updateSettings)

  const settingsFormKey = useMemo(
    () =>
      settings
        ? [
            settings.currency,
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
    const formData = new FormData(event.currentTarget)
    const draft = readRulesDraft(formData)

    if (!draft.currency) {
      setNotice('Currency code is required.')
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
      setNotice('Check the numeric settings fields before saving.')
      return
    }

    await runManagedAction(
      'settings',
      () => updateSettings(draft),
      'Local rules updated.',
    )
  }

  return {
    handleSettingsSubmit,
    settings,
    settingsFormKey,
  }
}
