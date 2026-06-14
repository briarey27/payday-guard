import { type ChangeEvent, type FormEvent, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { AppLocale, FinancialCheckpoint, Settings } from '@/domain/types'
import { Screen } from '@/shared/ui/Screen'
import { createTranslator } from '@/shared/i18n/messages'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatAmount } from '@/shared/lib/format'
import { addDays, formatDateForDisplay, todayKey } from '@/shared/lib/date'

function toSettingsDraft(settings: Settings) {
  return {
    locale: settings.locale,
    reserveBuffer: String(settings.reserveBuffer),
    lowDailyThreshold: String(settings.lowDailyThreshold),
    forecastHorizonDays: String(settings.forecastHorizonDays),
    missedCheckInGraceDays: String(settings.missedCheckInGraceDays),
    roundingMode: settings.roundingMode,
    includeTodayAsSpendDay: settings.includeTodayAsSpendDay,
    missedCheckInPolicy: settings.missedCheckInPolicy,
    activePlanningTargetId: settings.activePlanningTargetId ?? '',
  }
}

function readNumber(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function readTextFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.addEventListener('load', () => {
      resolve(typeof reader.result === 'string' ? reader.result : '')
    })
    reader.addEventListener('error', () => {
      reject(reader.error ?? new Error('Unable to read backup file.'))
    })
    reader.readAsText(file)
  })
}

export function SettingsScreen() {
  const { intlLocale, localizeMessage, t } = useI18n()
  const settings = useAppStore(appStoreSelectors.settings)
  const checkpoints = useAppStore(appStoreSelectors.financialCheckpoints)
  const balanceCorrections = useAppStore(appStoreSelectors.balanceCorrections)
  const dailyCheckIns = useAppStore(appStoreSelectors.dailyCheckIns)
  const optionalExpenses = useAppStore(appStoreSelectors.optionalExpenses)
  const updateSettings = useAppStore(appStoreSelectors.updateSettings)
  const updateCheckpoint = useAppStore(appStoreSelectors.updateCheckpoint)
  const deleteCheckpoint = useAppStore(appStoreSelectors.deleteCheckpoint)
  const exportBackupJson = useAppStore(appStoreSelectors.exportBackupJson)
  const importBackupJson = useAppStore(appStoreSelectors.importBackupJson)
  const resetAppData = useAppStore(appStoreSelectors.resetAppData)
  const actionErrorMessage = useAppStore(appStoreSelectors.actionErrorMessage)
  const isSaving = useAppStore(appStoreSelectors.isSaving)

  const [draft, setDraft] = useState(() => settings ? toSettingsDraft(settings) : null)
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const backupFileInputRef = useRef<HTMLInputElement>(null)

  if (!settings) {
    return <div className="card">{t('message.settingsNotLoaded')}</div>
  }

  const readySettings = settings
  const effectiveDraft = draft ?? toSettingsDraft(readySettings)
  const targetOptions = checkpoints.filter(
    (checkpoint) =>
      checkpoint.status === 'planned' &&
      (checkpoint.effect === 'target_reserve' || checkpoint.priority === 'critical' || checkpoint.priority === 'high'),
  )
  const sortedCheckpoints = [...checkpoints].sort((left, right) => {
    const leftDate = left.date ?? `9999-12-${String(left.dayOfMonth ?? 31).padStart(2, '0')}`
    const rightDate = right.date ?? `9999-12-${String(right.dayOfMonth ?? 31).padStart(2, '0')}`
    return leftDate.localeCompare(rightDate) || left.title.localeCompare(right.title)
  })
  const overdueOutflows = checkpoints.filter(
    (checkpoint) =>
      checkpoint.effect === 'outflow' &&
      checkpoint.status === 'planned' &&
      checkpoint.date &&
      checkpoint.date < todayKey(),
  )

  async function handleSettingsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await updateSettings({
      locale: effectiveDraft.locale,
      theme: readySettings.theme,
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
  }

  async function handleResolveCheckpoint(checkpoint: FinancialCheckpoint, status: FinancialCheckpoint['status']) {
    await updateCheckpoint({
      title: checkpoint.title,
      kind: checkpoint.kind,
      effect: checkpoint.effect,
      amount: checkpoint.amount,
      date: checkpoint.date,
      dayOfMonth: checkpoint.dayOfMonth,
      recurrence: checkpoint.recurrence,
      priority: checkpoint.priority,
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
      priority: checkpoint.priority,
      status: 'planned',
      id: checkpoint.id,
    })
    setRescheduleDates((current) => ({ ...current, [checkpoint.id]: '' }))
    setNotice(t('message.checkpointRescheduled'))
  }

  async function handleDeleteCheckpoint(checkpoint: FinancialCheckpoint) {
    await deleteCheckpoint(checkpoint.id)

    if (readySettings.activePlanningTargetId === checkpoint.id) {
      await updateSettings({
        locale: readySettings.locale,
        theme: readySettings.theme,
        activePlanningTargetId: undefined,
        roundingMode: readySettings.roundingMode,
        reserveBuffer: readySettings.reserveBuffer,
        forecastHorizonDays: readySettings.forecastHorizonDays,
        includeTodayAsSpendDay: readySettings.includeTodayAsSpendDay,
        lowDailyThreshold: readySettings.lowDailyThreshold,
        missedCheckInGraceDays: readySettings.missedCheckInGraceDays,
        missedCheckInPolicy: readySettings.missedCheckInPolicy,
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

  return (
    <Screen
      title={t('screen.settings.title')}
      subtitle={t('screen.settings.subtitle')}
      aside={<Link className="ghost-button" to="/">{t('nav.today')}</Link>}
    >
      <article className="card-grid">
        <div className="card">
          <p className="eyebrow">{t('settings.records')}</p>
          <h3>{t('settings.recordsCount', { count: checkpoints.length })}</h3>
          <p>{t('settings.recordsSummary', { checkIns: dailyCheckIns.length, corrections: balanceCorrections.length })}</p>
        </div>
        <div className="card">
          <p className="eyebrow">{t('settings.optionalExpenses')}</p>
          <h3>{optionalExpenses.length}</h3>
          <p>{formatAmount(optionalExpenses.reduce((sum, item) => sum + item.amount, 0), intlLocale)}</p>
        </div>
      </article>

      <form className="card form-grid" onSubmit={handleSettingsSubmit}>
        <p className="eyebrow">{t('settings.rules')}</p>
        <h3>{t('settings.rulesTitle')}</h3>
        <label>
          {t('language.label')}
          <select value={effectiveDraft.locale} onChange={(event) => setDraft({ ...effectiveDraft, locale: event.target.value as AppLocale })}>
            <option value="en">{t('language.en')}</option>
            <option value="ru">{t('language.ru')}</option>
          </select>
        </label>
        <label>
          {t('settings.activeTarget')}
          <select value={effectiveDraft.activePlanningTargetId} onChange={(event) => setDraft({ ...effectiveDraft, activePlanningTargetId: event.target.value })}>
            <option value="">{t('settings.targetNextIncome')}</option>
            {targetOptions.map((checkpoint) => (
              <option key={checkpoint.id} value={checkpoint.id}>{checkpoint.title}</option>
            ))}
          </select>
        </label>
        <label>
          {t('settings.reserveBuffer')}
          <input value={effectiveDraft.reserveBuffer} inputMode="decimal" onChange={(event) => setDraft({ ...effectiveDraft, reserveBuffer: event.target.value })} />
        </label>
        <label>
          {t('settings.lowDailyThreshold')}
          <input value={effectiveDraft.lowDailyThreshold} inputMode="decimal" onChange={(event) => setDraft({ ...effectiveDraft, lowDailyThreshold: event.target.value })} />
        </label>
        <label>
          {t('settings.forecastHorizonDays')}
          <input value={effectiveDraft.forecastHorizonDays} inputMode="numeric" onChange={(event) => setDraft({ ...effectiveDraft, forecastHorizonDays: event.target.value })} />
        </label>
        <label>
          {t('settings.missedCheckInGraceDays')}
          <input value={effectiveDraft.missedCheckInGraceDays} inputMode="numeric" onChange={(event) => setDraft({ ...effectiveDraft, missedCheckInGraceDays: event.target.value })} />
        </label>
        <label className="inline-field">
          <input
            checked={effectiveDraft.includeTodayAsSpendDay}
            type="checkbox"
            onChange={(event) => setDraft({ ...effectiveDraft, includeTodayAsSpendDay: event.target.checked })}
          />
          {t('settings.includeTodayAsSpendDay')}
        </label>
        <button className="action-button" type="submit">{t('settings.saveSettings')}</button>
      </form>

      <article className="card">
        <p className="eyebrow">{t('settings.planningCheckpoints')}</p>
        {sortedCheckpoints.length === 0 ? (
          <p>{t('settings.noCheckpoints')}</p>
        ) : (
          <ul className="plain-list">
            {sortedCheckpoints.map((checkpoint) => (
              <li key={checkpoint.id}>
                <strong>{checkpoint.title}</strong>
                <span>
                  {checkpoint.recurrence === 'monthly' && checkpoint.dayOfMonth
                    ? t('today.checkpoint.monthlyOnDay', { day: checkpoint.dayOfMonth })
                    : checkpoint.date ? formatDateForDisplay(checkpoint.date, intlLocale) : t('common.noDate')}
                  {' · '}
                  {t(`enum.effect.${checkpoint.effect}`)}
                  {' · '}
                  {t(`enum.status.${checkpoint.status}`)}
                  {readySettings.activePlanningTargetId === checkpoint.id ? ` · ${t('settings.activeTargetSuffix')}` : ''}
                </span>
                <span>{formatAmount(checkpoint.amount, intlLocale)}</span>
                {checkpoint.status === 'planned' ? (
                  <div className="action-row">
                    <button className="ghost-button" type="button" onClick={() => void handleResolveCheckpoint(checkpoint, 'completed')}>{t('common.completed')}</button>
                    <button className="ghost-button" type="button" onClick={() => void handleResolveCheckpoint(checkpoint, 'skipped')}>{t('common.skipped')}</button>
                    <button className="ghost-button" type="button" onClick={() => void handleResolveCheckpoint(checkpoint, 'archived')}>{t('common.archived')}</button>
                  </div>
                ) : null}
                {checkpoint.status === 'planned' ? (
                  <div className="inline-controls">
                    <input
                      aria-label={`New planning date for ${checkpoint.title}`}
                      type="date"
                      value={rescheduleDates[checkpoint.id] ?? addDays(todayKey(), 1)}
                      onChange={(event) => setRescheduleDates((current) => ({
                        ...current,
                        [checkpoint.id]: event.target.value,
                      }))}
                    />
                    <button className="ghost-button" type="button" onClick={() => void handleRescheduleCheckpoint(checkpoint)}>{t('common.reschedule')}</button>
                  </div>
                ) : null}
                <button className="ghost-button" type="button" onClick={() => void handleDeleteCheckpoint(checkpoint)}>{t('common.delete')}</button>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card">
        <p className="eyebrow">{t('settings.overdueOutflows')}</p>
        {overdueOutflows.length === 0 ? (
          <p>{t('settings.noOverdue')}</p>
        ) : (
          <ul className="plain-list">
            {overdueOutflows.map((checkpoint) => (
              <li key={checkpoint.id}>
                <strong>{checkpoint.title}</strong>
                <span>{checkpoint.date ? formatDateForDisplay(checkpoint.date, intlLocale) : t('common.noDate')}</span>
                <span>{formatAmount(checkpoint.amount, intlLocale)}</span>
                <button className="ghost-button" type="button" onClick={() => void handleResolveCheckpoint(checkpoint, 'completed')}>{t('common.completed')}</button>
                <button className="ghost-button" type="button" onClick={() => void handleResolveCheckpoint(checkpoint, 'skipped')}>{t('common.skipped')}</button>
                <button className="ghost-button" type="button" onClick={() => void handleResolveCheckpoint(checkpoint, 'archived')}>{t('common.archived')}</button>
                <div className="inline-controls">
                  <input
                    aria-label={`New date for ${checkpoint.title}`}
                    type="date"
                    value={rescheduleDates[checkpoint.id] ?? addDays(todayKey(), 1)}
                    onChange={(event) => setRescheduleDates((current) => ({
                      ...current,
                      [checkpoint.id]: event.target.value,
                    }))}
                  />
                  <button className="ghost-button" type="button" onClick={() => void handleRescheduleCheckpoint(checkpoint)}>{t('common.reschedule')}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card form-grid">
        <p className="eyebrow">{t('settings.backup.eyebrow')}</p>
        <h3>{t('settings.backup.title')}</h3>
        <div className="settings-inline-actions">
          <button className="ghost-button" type="button" onClick={() => void handleExport()}>{t('settings.backup.export')}</button>
          <button className="action-button" type="button" onClick={() => backupFileInputRef.current?.click()}>{t('settings.backup.import')}</button>
        </div>
        <input
          ref={backupFileInputRef}
          aria-label={t('settings.backup.file')}
          className="sr-only"
          type="file"
          accept=".json,application/json"
          onChange={(event) => void handleImportFile(event)}
        />
      </article>

      <article className="card form-grid">
        <p className="eyebrow">{t('settings.reset.eyebrow')}</p>
        <h3>{t('settings.reset.title')}</h3>
        <p className="muted-copy">{t('settings.reset.description')}</p>
        <button
          className="action-button action-button--danger"
          disabled={isSaving}
          type="button"
          onClick={() => void handleResetAppData()}
        >
          {t('settings.reset.button')}
        </button>
      </article>

      {notice ? <p className="notice notice--safe">{notice}</p> : null}
      {actionErrorMessage ? <p className="notice notice--danger">{localizeMessage(actionErrorMessage)}</p> : null}
    </Screen>
  )
}
