import { type ChangeEvent, type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { FinancialCheckpoint } from '@/domain/types'
import { getNextUnresolvedMonthlyOccurrenceDate } from '@/domain/checkpoint-occurrences'
import { createTranslator } from '@/shared/i18n/messages'
import { useI18n } from '@/shared/i18n/useI18n'
import { addDays, todayKey } from '@/shared/lib/date'
import {
  getOverdueOutflows,
  getPlanningTargetOptions,
  getSortedCheckpoints,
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
  const { intlLocale, localizeMessage, t } = useI18n()
  const settings = useAppStore(appStoreSelectors.settings)
  const checkpoints = useAppStore(appStoreSelectors.financialCheckpoints)
  const occurrenceResolutions = useAppStore(appStoreSelectors.checkpointOccurrenceResolutions)
  const balanceCorrections = useAppStore(appStoreSelectors.balanceCorrections)
  const dailyCheckIns = useAppStore(appStoreSelectors.dailyCheckIns)
  const optionalExpenses = useAppStore(appStoreSelectors.optionalExpenses)
  const updateSettings = useAppStore(appStoreSelectors.updateSettings)
  const updateCheckpoint = useAppStore(appStoreSelectors.updateCheckpoint)
  const resolveCheckpointOccurrence = useAppStore(appStoreSelectors.resolveCheckpointOccurrence)
  const deleteCheckpoint = useAppStore(appStoreSelectors.deleteCheckpoint)
  const exportBackupJson = useAppStore(appStoreSelectors.exportBackupJson)
  const exportCsv = useAppStore(appStoreSelectors.exportCsv)
  const importBackupJson = useAppStore(appStoreSelectors.importBackupJson)
  const resetAppData = useAppStore(appStoreSelectors.resetAppData)
  const actionErrorMessage = useAppStore(appStoreSelectors.actionErrorMessage)
  const isSaving = useAppStore(appStoreSelectors.isSaving)

  const [draft, setDraft] = useState(() => settings ? toSettingsDraft(settings) : null)
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null)

  const effectiveDraft = settings ? draft ?? toSettingsDraft(settings) : null
  const targetOptions = useMemo(() => getPlanningTargetOptions(checkpoints), [checkpoints])
  const sortedCheckpoints = useMemo(() => getSortedCheckpoints(checkpoints), [checkpoints])
  const overdueOutflows = useMemo(() => getOverdueOutflows(checkpoints), [checkpoints])
  const optionalExpensesTotal = useMemo(
    () => optionalExpenses.reduce((sum, item) => sum + item.amount, 0),
    [optionalExpenses],
  )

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
      displayName: effectiveDraft.displayName,
      locale: effectiveDraft.locale,
      theme: effectiveDraft.theme,
      calculationMode: 'simple',
      activePlanningTargetId: effectiveDraft.activePlanningTargetId || undefined,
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

  async function handleResolveCheckpoint(checkpoint: FinancialCheckpoint, status: FinancialCheckpoint['status']) {
    if (
      checkpoint.recurrence === 'monthly' &&
      (status === 'completed' || status === 'skipped')
    ) {
      const occurrenceDate = getNextUnresolvedMonthlyOccurrenceDate(
        checkpoint,
        occurrenceResolutions,
      )

      if (!occurrenceDate) {
        return
      }

      await resolveCheckpointOccurrence({
        checkpointId: checkpoint.id,
        occurrenceDate,
        status,
      })
      setNotice(t('message.checkpointOccurrenceMarked', {
        date: occurrenceDate,
        status: t(`enum.status.${status}`),
      }))
      return
    }

    await updateCheckpoint({
      title: checkpoint.title,
      kind: checkpoint.kind,
      effect: checkpoint.effect,
      amount: checkpoint.amount,
      date: checkpoint.date,
      dayOfMonth: checkpoint.dayOfMonth,
      recurrence: checkpoint.recurrence,
      status,
      id: checkpoint.id,
    })
    setNotice(t('message.checkpointMarked', { status: t(`enum.status.${status}`) }))
  }

  async function handleRescheduleCheckpoint(checkpoint: FinancialCheckpoint) {
    const nextDate = rescheduleDates[checkpoint.id] ?? addDays(todayKey(), 1)

    await updateCheckpoint({
      title: checkpoint.title,
      kind: checkpoint.kind,
      effect: checkpoint.effect,
      amount: checkpoint.amount,
      date: nextDate,
      dayOfMonth: undefined,
      recurrence: 'none',
      status: 'planned',
      id: checkpoint.id,
    })
    setRescheduleDates((current) => ({ ...current, [checkpoint.id]: '' }))
    setNotice(t('message.checkpointRescheduled'))
  }

  function setRescheduleDate(checkpointId: string, date: string) {
    setRescheduleDates((current) => ({
      ...current,
      [checkpointId]: date,
    }))
  }

  async function handleDeleteCheckpoint(checkpoint: FinancialCheckpoint) {
    if (!settings) {
      return
    }

    await deleteCheckpoint(checkpoint.id)

    if (settings.activePlanningTargetId === checkpoint.id) {
      await updateSettings({
        displayName: settings.displayName,
        locale: settings.locale,
        theme: settings.theme,
        calculationMode: 'simple',
        activePlanningTargetId: undefined,
        roundingMode: settings.roundingMode,
        reserveBuffer: settings.reserveBuffer,
        forecastHorizonDays: settings.forecastHorizonDays,
        includeTodayAsSpendDay: settings.includeTodayAsSpendDay,
        lowDailyThreshold: settings.lowDailyThreshold,
        missedCheckInGraceDays: settings.missedCheckInGraceDays,
        missedCheckInPolicy: settings.missedCheckInPolicy,
      })
      setDraft((current) => current ? { ...current, activePlanningTargetId: '' } : current)
    }

    setNotice(t('message.checkpointDeleted'))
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
      setRescheduleDates({})
      setNotice(t('message.appReset'))
    } catch {
      setNotice(null)
    }
  }

  return {
    actionErrorMessage,
    backup: {
      exportBackup: handleExport,
      exportCsv: handleCsvExport,
      importFile: handleImportFile,
    },
    checkpointList: {
      deleteCheckpoint: handleDeleteCheckpoint,
      getNextOccurrenceDate: (checkpoint: FinancialCheckpoint) =>
        getNextUnresolvedMonthlyOccurrenceDate(checkpoint, occurrenceResolutions),
      overdueOutflows,
      rescheduleCheckpoint: handleRescheduleCheckpoint,
      rescheduleDates,
      resolveCheckpoint: handleResolveCheckpoint,
      setRescheduleDate,
      sortedCheckpoints,
    },
    i18n: {
      intlLocale,
      localizeMessage,
      t,
    },
    isSaving,
    notice,
    records: {
      balanceCorrectionsCount: balanceCorrections.length,
      checkpointsCount: checkpoints.length,
      dailyCheckInsCount: dailyCheckIns.length,
      optionalExpensesCount: optionalExpenses.length,
      optionalExpensesTotal,
    },
    reset: {
      resetAppData: handleResetAppData,
    },
    settings,
    settingsForm: {
      draft: effectiveDraft,
      submit: handleSettingsSubmit,
      targetOptions,
      updateDraft,
    },
  }
}

export type SettingsScreenController = ReturnType<typeof useSettingsScreenController>
