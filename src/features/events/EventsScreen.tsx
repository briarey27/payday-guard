import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type {
  CheckpointEffect,
  CheckpointKind,
  FinancialCheckpoint,
  Recurrence,
} from '@/domain/types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { Screen } from '@/shared/ui/Screen'
import { Select } from '@/shared/ui/Select'
import { TextInput } from '@/shared/ui/TextInput'

import styles from './EventsScreen.module.css'

interface EventDraft {
  amount: string
  date: string
  dayOfMonth: string
  effect: CheckpointEffect
  recurrence: Recurrence
  title: string
}

const EMPTY_DRAFT: EventDraft = {
  amount: '',
  date: '',
  dayOfMonth: '1',
  effect: 'outflow',
  recurrence: 'monthly',
  title: '',
}

function toDraft(checkpoint: FinancialCheckpoint): EventDraft {
  return {
    amount: String(checkpoint.amount),
    date: checkpoint.date ?? '',
    dayOfMonth: String(checkpoint.dayOfMonth ?? 1),
    effect: checkpoint.effect,
    recurrence: checkpoint.recurrence,
    title: checkpoint.title,
  }
}

function getKind(effect: CheckpointEffect): CheckpointKind {
  if (effect === 'inflow') {
    return 'income'
  }

  if (effect === 'target_reserve') {
    return 'saving_goal'
  }

  return 'mandatory_payment'
}

function getSortDate(checkpoint: FinancialCheckpoint) {
  return checkpoint.date ?? `9999-12-${String(checkpoint.dayOfMonth ?? 31).padStart(2, '0')}`
}

function getAccentClass(effect: CheckpointEffect) {
  if (effect === 'inflow') {
    return styles.inflow
  }

  if (effect === 'target_reserve') {
    return styles.reserve
  }

  return styles.outflow
}

export function EventsScreen() {
  const checkpoints = useAppStore(appStoreSelectors.financialCheckpoints)
  const settings = useAppStore(appStoreSelectors.settings)
  const addCheckpoint = useAppStore(appStoreSelectors.addCheckpoint)
  const updateCheckpoint = useAppStore(appStoreSelectors.updateCheckpoint)
  const deleteCheckpoint = useAppStore(appStoreSelectors.deleteCheckpoint)
  const updateSettings = useAppStore(appStoreSelectors.updateSettings)
  const isSaving = useAppStore(appStoreSelectors.isSaving)
  const { intlLocale, t } = useI18n()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<EventDraft>(EMPTY_DRAFT)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const sortedCheckpoints = useMemo(
    () => [...checkpoints].sort((left, right) => (
      getSortDate(left).localeCompare(getSortDate(right)) || left.title.localeCompare(right.title)
    )),
    [checkpoints],
  )
  const activeCheckpoints = sortedCheckpoints.filter((checkpoint) => checkpoint.status !== 'archived')
  const archivedCheckpoints = sortedCheckpoints.filter((checkpoint) => checkpoint.status === 'archived')

  function openCreate() {
    setEditingId(null)
    setDraft(EMPTY_DRAFT)
    setNotice(null)
    setIsEditorOpen(true)
  }

  function openEdit(checkpoint: FinancialCheckpoint) {
    setEditingId(checkpoint.id)
    setDraft(toDraft(checkpoint))
    setNotice(null)
    setIsEditorOpen(true)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(draft.amount)
    const dayOfMonth = Math.trunc(Number(draft.dayOfMonth))
    const recurrence = draft.effect === 'target_reserve' ? 'none' : draft.recurrence

    if (!draft.title.trim() || !Number.isFinite(amount) || amount <= 0) {
      setNotice(t('message.addTitleAmount'))
      return
    }

    if (recurrence === 'none' && !draft.date) {
      setNotice(t('message.chooseCheckpointDate'))
      return
    }

    if (recurrence === 'monthly' && (dayOfMonth < 1 || dayOfMonth > 31)) {
      setNotice(t('message.monthlyDayInvalid'))
      return
    }

    const existing = checkpoints.find((checkpoint) => checkpoint.id === editingId)
    const input = {
      title: draft.title.trim(),
      kind: existing && existing.effect === draft.effect ? existing.kind : getKind(draft.effect),
      effect: draft.effect,
      amount,
      date: recurrence === 'none' ? draft.date : undefined,
      dayOfMonth: recurrence === 'monthly' ? dayOfMonth : undefined,
      recurrence,
    }

    if (existing) {
      await updateCheckpoint({ ...input, id: existing.id, status: existing.status })
      setNotice(t('events.updated'))
    } else {
      await addCheckpoint(input)
      setNotice(t('events.created'))
    }

    setIsEditorOpen(false)
  }

  async function setArchived(checkpoint: FinancialCheckpoint, archived: boolean) {
    await updateCheckpoint({
      id: checkpoint.id,
      title: checkpoint.title,
      kind: checkpoint.kind,
      effect: checkpoint.effect,
      amount: checkpoint.amount,
      date: checkpoint.date,
      dayOfMonth: checkpoint.dayOfMonth,
      recurrence: checkpoint.recurrence,
      status: archived ? 'archived' : 'planned',
    })
  }

  async function remove(checkpoint: FinancialCheckpoint) {
    if (!globalThis.confirm(t('events.deleteConfirm', { title: checkpoint.title }))) {
      return
    }

    await deleteCheckpoint(checkpoint.id)

    if (settings?.activePlanningTargetId === checkpoint.id) {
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
    }

    setNotice(t('message.checkpointDeleted'))
  }

  function renderEvent(checkpoint: FinancialCheckpoint) {
    const date = checkpoint.recurrence === 'monthly'
      ? t('today.checkpoint.monthlyOnDay', { day: checkpoint.dayOfMonth ?? 1 })
      : checkpoint.date
        ? formatDateForDisplay(checkpoint.date, intlLocale)
        : t('common.noDate')

    return (
      <li className={`${styles.eventCard} ${getAccentClass(checkpoint.effect)}`} key={checkpoint.id}>
        <div className={styles.eventMain}>
          <strong>{checkpoint.title}</strong>
          <span className={styles.eventMeta}>{t(`enum.effect.${checkpoint.effect}`)} · {date}</span>
          <div className={styles.actions}>
            <Button variant="ghost" onClick={() => openEdit(checkpoint)}>{t('events.edit')}</Button>
            <Button variant="ghost" onClick={() => void setArchived(checkpoint, checkpoint.status !== 'archived')}>
              {checkpoint.status === 'archived' ? t('events.restore') : t('common.archived')}
            </Button>
            <Button variant="ghost" onClick={() => void remove(checkpoint)}>{t('common.delete')}</Button>
          </div>
        </div>
        <div className={styles.eventSide}>
          <span className={styles.amount}>{checkpoint.effect === 'inflow' ? '+' : checkpoint.effect === 'outflow' ? '−' : ''}{formatAmount(checkpoint.amount, intlLocale)}</span>
          {settings?.activePlanningTargetId === checkpoint.id ? (
            <span className={styles.eventMeta}>{t('settings.activeTargetSuffix')}</span>
          ) : null}
        </div>
      </li>
    )
  }

  return (
    <Screen>
      <section className={styles.intro}>
        <div className={styles.introCopy}>
          <h2>{t('events.title')}</h2>
          <p>{t('events.description')}</p>
        </div>
        <Button aria-label={t('events.add')} className={styles.addButton} onClick={openCreate}>+</Button>
      </section>

      {notice ? <p className={styles.notice}>{notice}</p> : null}

      {activeCheckpoints.length === 0 ? (
        <article className="card">
          <p>{t('events.empty')}</p>
          <Button onClick={openCreate}>{t('events.add')}</Button>
        </article>
      ) : (
        <ul className={styles.list}>{activeCheckpoints.map(renderEvent)}</ul>
      )}

      {archivedCheckpoints.length > 0 ? (
        <>
          <h3 className={styles.sectionTitle}>{t('events.archived')}</h3>
          <ul className={styles.list}>{archivedCheckpoints.map(renderEvent)}</ul>
        </>
      ) : null}

      <BottomSheetModal
        closeLabel={t('events.closeEditor')}
        open={isEditorOpen}
        title={editingId ? t('events.editTitle') : t('events.addTitle')}
        onOpenChange={setIsEditorOpen}
      >
        <form className={styles.form} onSubmit={submit}>
          <TextInput label={t('today.checkpoint.titleField')} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} />
          <TextInput inputMode="decimal" label={t('today.checkpoint.amount')} value={draft.amount} onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))} />
          <Select
            label={t('today.checkpoint.type')}
            options={[
              { label: t('enum.effect.inflow'), value: 'inflow' },
              { label: t('enum.effect.outflow'), value: 'outflow' },
              { label: t('enum.effect.target_reserve'), value: 'target_reserve' },
            ]}
            value={draft.effect}
            onChange={(event) => setDraft((current) => ({ ...current, effect: event.target.value as CheckpointEffect }))}
          />
          <Select
            disabled={draft.effect === 'target_reserve'}
            label={t('today.checkpoint.recurrence')}
            options={[
              { label: t('enum.recurrence.monthly'), value: 'monthly' },
              { label: t('enum.recurrence.none'), value: 'none' },
            ]}
            value={draft.effect === 'target_reserve' ? 'none' : draft.recurrence}
            onChange={(event) => setDraft((current) => ({ ...current, recurrence: event.target.value as Recurrence }))}
          />
          {draft.recurrence === 'monthly' && draft.effect !== 'target_reserve' ? (
            <TextInput label={t('today.checkpoint.dayOfMonth')} max={31} min={1} type="number" value={draft.dayOfMonth} onChange={(event) => setDraft((current) => ({ ...current, dayOfMonth: event.target.value }))} />
          ) : (
            <TextInput label={t('today.checkpoint.date')} type="date" value={draft.date} onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))} />
          )}
          {notice ? <p className={styles.notice}>{notice}</p> : null}
          <div className={styles.formActions}>
            <Button disabled={isSaving} fullWidth type="submit">{editingId ? t('events.saveChanges') : t('events.create')}</Button>
            <Button fullWidth variant="ghost" onClick={() => setIsEditorOpen(false)}>{t('today.checkIn.cancel')}</Button>
          </div>
        </form>
      </BottomSheetModal>
    </Screen>
  )
}
