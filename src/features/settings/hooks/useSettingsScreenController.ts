import { type ChangeEvent, type FormEvent, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { createTranslator } from '@/shared/i18n/messages'
import { useI18n } from '@/shared/i18n/useI18n'
import {
  readNumber,
  readTextFile,
  type SettingsDraft,
  toSettingsDraft,
} from '@/features/settings/lib/settings-screen-model'

interface UseSettingsScreenControllerOptions {
  onPreferencesSaved?: () => Promise<void> | void
}

export function useSettingsScreenController(
  options: UseSettingsScreenControllerOptions = {},
) {
  const { t } = useI18n()
  const settings = useAppStore(appStoreSelectors.settings)
  const updateSettings = useAppStore(appStoreSelectors.updateSettings)
  const exportBackupJson = useAppStore(appStoreSelectors.exportBackupJson)
  const exportCsv = useAppStore(appStoreSelectors.exportCsv)
  const importBackupJson = useAppStore(appStoreSelectors.importBackupJson)
  const resetAppData = useAppStore(appStoreSelectors.resetAppData)
  const isSaving = useAppStore(appStoreSelectors.isSaving)

  const [draft, setDraft] = useState(() => settings ? toSettingsDraft(settings) : null)
  const [notice, setNotice] = useState<string | null>(null)

  const effectiveDraft = settings ? draft ?? toSettingsDraft(settings) : null

  function updateDraft(patch: Partial<SettingsDraft>) {
    if (!effectiveDraft) {
      return
    }

    setDraft({ ...effectiveDraft, ...patch })
  }

  async function handleSettingsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!settings || !effectiveDraft) {
      return
    }

    await updateSettings({
      displayName: settings.displayName,
      locale: effectiveDraft.locale,
      theme: effectiveDraft.theme,
      calculationMode: effectiveDraft.calculationMode,
      activePlanningTargetId: settings.activePlanningTargetId,
      roundingMode: effectiveDraft.roundingMode,
      reserveBuffer: readNumber(effectiveDraft.reserveBuffer),
      forecastHorizonDays: readNumber(effectiveDraft.forecastHorizonDays),
      includeTodayAsSpendDay: effectiveDraft.includeTodayAsSpendDay,
      lowDailyThreshold: readNumber(effectiveDraft.lowDailyThreshold),
      missedCheckInGraceDays: readNumber(effectiveDraft.missedCheckInGraceDays),
      missedCheckInPolicy: effectiveDraft.missedCheckInPolicy,
    })
    setNotice(createTranslator(effectiveDraft.locale)('message.settingsSaved'))
    await options.onPreferencesSaved?.()
  }

  async function handleExport() {
    const json = await exportBackupJson()
    const url = globalThis.URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')

    link.href = url
    link.download = `payday-guard-backup-${new Date().toISOString().slice(0, 10)}.json`
    document.body.append(link)
    link.click()
    link.remove()
    globalThis.URL.revokeObjectURL(url)
    setNotice(t('message.backupExported'))
  }

  async function handleCsvExport() {
    const csv = await exportCsv()
    const url = globalThis.URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')

    link.href = url
    link.download = `payday-guard-export-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.append(link)
    link.click()
    link.remove()
    globalThis.URL.revokeObjectURL(url)
    setNotice(t('message.csvExported'))
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) {
      return
    }

    try {
      await importBackupJson(await readTextFile(file))
      setNotice(t('message.backupImported'))
    } catch {
      setNotice(null)
    }
  }

  async function handleResetAppData() {
    if (!globalThis.confirm(t('settings.reset.confirm'))) {
      return
    }

    try {
      await resetAppData()
      setDraft(null)
      setNotice(t('message.appReset'))
    } catch {
      setNotice(null)
    }
  }

  return {
    backup: {
      exportBackup: handleExport,
      exportCsv: handleCsvExport,
      importFile: handleImportFile,
    },
    i18n: {
      t,
    },
    isSaving,
    dismissNotice: () => setNotice(null),
    notice,
    reset: {
      resetAppData: handleResetAppData,
    },
    settings,
    settingsForm: {
      draft: effectiveDraft,
      submit: handleSettingsSubmit,
      updateDraft,
    },
  }
}

export type SettingsScreenController = ReturnType<typeof useSettingsScreenController>
