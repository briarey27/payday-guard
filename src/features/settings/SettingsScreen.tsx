import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { AppLocale, FinancialCheckpoint, Settings } from '@/domain/types'
import { Screen } from '@/shared/ui/Screen'
import { createTranslator } from '@/shared/i18n/messages'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatCurrency } from '@/shared/lib/format'
import { addDays, formatDateForDisplay, todayKey } from '@/shared/lib/date'

function toSettingsDraft(settings: Settings) {
  return {
    locale: settings.locale,
    currency: settings.currency,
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
  const actionErrorMessage = useAppStore(appStoreSelectors.actionErrorMessage)

  const [draft, setDraft] = useState(() => settings ? toSettingsDraft(settings) : null)
  const [backupJson, setBackupJson] = useState('')
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null)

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
      currency: effectiveDraft.currency,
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
        currency: readySettings.currency,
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
    setBackupJson(json)
    setNotice(t('message.backupExported'))
  }

  async function handleImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await importBackupJson(backupJson)
      setNotice(t('message.backupImported'))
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
          <p>{formatCurrency(optionalExpenses.reduce((sum, item) => sum + item.amount, 0), readySettings.currency, intlLocale)}</p>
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
          {t('settings.currency')}
          <input value={effectiveDraft.currency} onChange={(event) => setDraft({ ...effectiveDraft, currency: event.target.value })} />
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
                <span>{formatCurrency(checkpoint.amount, readySettings.currency, intlLocale)}</span>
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
                <span>{formatCurrency(checkpoint.amount, readySettings.currency, intlLocale)}</span>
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

      <form className="card form-grid" onSubmit={handleImport}>
        <p className="eyebrow">{t('settings.backup.eyebrow')}</p>
        <h3>{t('settings.backup.title')}</h3>
        <button className="ghost-button" type="button" onClick={() => void handleExport()}>{t('settings.backup.export')}</button>
        <label>
          {t('settings.backup.json')}
          <textarea value={backupJson} rows={8} onChange={(event) => setBackupJson(event.target.value)} />
        </label>
        <button className="action-button" type="submit">{t('settings.backup.import')}</button>
      </form>

      {notice ? <p className="notice notice--safe">{notice}</p> : null}
      {actionErrorMessage ? <p className="notice notice--danger">{localizeMessage(actionErrorMessage)}</p> : null}
    </Screen>
  )
}
