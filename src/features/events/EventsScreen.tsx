import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { calculateDebtProjection } from '@/domain/debt-analysis'
import type {
  CheckpointEffect,
  CheckpointKind,
  DebtProductType,
  FinancialCheckpoint,
  Recurrence,
} from '@/domain/types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay, todayKey } from '@/shared/lib/date'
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
  debtPayoffAmount: string
  debtPlannedEndDate: string
  debtProductType: DebtProductType
  eventType: CheckpointEffect | 'credit'
  recurrence: Recurrence
  title: string
}

const EMPTY_DRAFT: EventDraft = {
  amount: '',
  date: '',
  dayOfMonth: '1',
  debtPayoffAmount: '',
  debtPlannedEndDate: '',
  debtProductType: 'installment_loan',
  eventType: 'outflow',
  recurrence: 'monthly',
  title: '',
}

function toDraft(checkpoint: FinancialCheckpoint): EventDraft {
  return {
    amount: String(checkpoint.amount),
    date: checkpoint.date ?? '',
    dayOfMonth: String(checkpoint.dayOfMonth ?? 1),
    debtPayoffAmount: checkpoint.debt?.payoffAmount === undefined ? '' : String(checkpoint.debt.payoffAmount),
    debtPlannedEndDate: checkpoint.debt?.plannedEndDate ?? '',
    debtProductType: checkpoint.debt?.productType ?? 'installment_loan',
    eventType: checkpoint.kind === 'debt_payment' ? 'credit' : checkpoint.effect,
    recurrence: checkpoint.recurrence,
    title: checkpoint.title,
  }
}

function getEffect(eventType: EventDraft['eventType']): CheckpointEffect {
  return eventType === 'credit' ? 'outflow' : eventType
}

function getKind(eventType: EventDraft['eventType']): CheckpointKind {
  if (eventType === 'credit') {
    return 'debt_payment'
  }

  if (eventType === 'inflow') {
    return 'income'
  }

  if (eventType === 'target_reserve') {
    return 'saving_goal'
  }

  return 'mandatory_payment'
}

function getSortDate(checkpoint: FinancialCheckpoint) {
  return checkpoint.date ?? `9999-12-${String(checkpoint.dayOfMonth ?? 31).padStart(2, '0')}`
}

function getAccentClass(checkpoint: FinancialCheckpoint) {
  if (checkpoint.kind === 'debt_payment') {
    return styles.debt
  }

  if (checkpoint.effect === 'inflow') {
    return styles.inflow
  }

  if (checkpoint.effect === 'target_reserve') {
    return styles.reserve
  }

  return styles.outflow
}

function EventKindIcon({ checkpoint }: { checkpoint: FinancialCheckpoint }) {
  if (checkpoint.effect === 'target_reserve') {
    return (
      <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      </svg>
    )
  }

  const isInflow = checkpoint.effect === 'inflow'

  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d={isInflow ? 'M12 19V5m0 0-5 5m5-5 5 5' : 'M12 5v14m0 0-5-5m5 5 5-5'} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  )
}

function EditIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="m4.5 16.8-.7 3.4 3.4-.7L18.4 8.3l-2.7-2.7L4.5 16.8Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="m14.6 6.7 2.7 2.7" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function ArchiveIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M5 8h14v11H5V8Zm-1-4h16v4H4V4Zm5 8h6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  )
}

function DeleteIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M5 7h14m-9-3h4l1 3H9l1-3Zm-3 3 1 13h8l1-13M10 11v5m4-5v5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  )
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
  const incomeTotal = activeCheckpoints.reduce(
    (total, checkpoint) => total + (checkpoint.effect === 'inflow' ? checkpoint.amount : 0),
    0,
  )
  const protectedTotal = activeCheckpoints.reduce(
    (total, checkpoint) => total + (checkpoint.effect === 'inflow' ? 0 : checkpoint.amount),
    0,
  )
  const monthLabel = new Intl.DateTimeFormat(intlLocale, { month: 'long' }).format(new Date())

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
    const effect = getEffect(draft.eventType)
    const recurrence = draft.eventType === 'target_reserve'
      ? 'none'
      : draft.eventType === 'credit'
        ? 'monthly'
        : draft.recurrence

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

    const debtPayoffAmount = Number(draft.debtPayoffAmount)

    if (
      draft.eventType === 'credit' &&
      draft.debtProductType === 'installment_loan' &&
      (
        !Number.isFinite(debtPayoffAmount) ||
        debtPayoffAmount <= 0 ||
        !draft.debtPlannedEndDate
      )
    ) {
      setNotice(t('message.debtDetailsRequired'))
      return
    }

    const existing = checkpoints.find((checkpoint) => checkpoint.id === editingId)
    const kind = draft.eventType === 'credit'
      ? 'debt_payment'
      : existing && existing.effect === effect && existing.kind !== 'debt_payment'
        ? existing.kind
        : getKind(draft.eventType)
    const input = {
      title: draft.title.trim(),
      kind,
      effect,
      amount,
      date: recurrence === 'none' ? draft.date : undefined,
      dayOfMonth: recurrence === 'monthly' ? dayOfMonth : undefined,
      recurrence,
      ...(draft.eventType === 'credit' ? {
        debt: draft.debtProductType === 'credit_card'
          ? { productType: 'credit_card' as const }
          : {
              productType: 'installment_loan' as const,
              payoffAmount: debtPayoffAmount,
              plannedEndDate: draft.debtPlannedEndDate,
            },
      } : {}),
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
      debt: checkpoint.debt,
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
    const debtProjection = calculateDebtProjection(checkpoint, todayKey())
    const effectLabel = checkpoint.kind === 'debt_payment'
      ? checkpoint.debt?.productType === 'credit_card'
        ? t('events.credit.cardType')
        : t('events.credit.loanType')
      : t(`enum.effect.${checkpoint.effect}`)

    return (
      <li className={`${styles.eventRow} ${getAccentClass(checkpoint)}`} key={checkpoint.id}>
        <span className={styles.eventIcon}><EventKindIcon checkpoint={checkpoint} /></span>
        <div className={styles.eventMain}>
          <strong>{checkpoint.title}</strong>
          <span className={styles.eventMeta}>{effectLabel} · {date}</span>
          {settings?.activePlanningTargetId === checkpoint.id ? (
            <span className={styles.activeTarget}>{t('settings.activeTargetSuffix')}</span>
          ) : null}
        </div>
        <span className={styles.amount}>{checkpoint.effect === 'inflow' ? '+' : checkpoint.effect === 'outflow' ? '−' : ''}{formatAmount(checkpoint.amount, intlLocale)}</span>
        <div className={styles.actions}>
          <button aria-label={t('events.edit')} className={styles.iconButton} type="button" onClick={() => openEdit(checkpoint)}>
            <EditIcon />
          </button>
          <button
            aria-label={checkpoint.status === 'archived' ? t('events.restore') : t('common.archived')}
            className={styles.iconButton}
            type="button"
            onClick={() => void setArchived(checkpoint, checkpoint.status !== 'archived')}
          >
            <ArchiveIcon />
          </button>
          <button aria-label={t('common.delete')} className={`${styles.iconButton} ${styles.deleteButton}`} type="button" onClick={() => void remove(checkpoint)}>
            <DeleteIcon />
          </button>
        </div>
        {debtProjection ? (
          <section className={styles.debtInsight} aria-label={t('events.credit.detailsTitle')}>
            <div className={styles.debtInsightHeader}>
              <strong>{t('events.credit.detailsTitle')}</strong>
              <span>{t('events.credit.noRating')}</span>
            </div>
            <dl>
              <div>
                <dt>{t('events.credit.payoffAmount')}</dt>
                <dd>{formatAmount(debtProjection.payoffAmount, intlLocale)}</dd>
              </div>
              <div>
                <dt>{t('events.credit.remainingPayments')}</dt>
                <dd>{debtProjection.remainingPaymentCount}</dd>
              </div>
              <div>
                <dt>{t('events.credit.remainingTotal')}</dt>
                <dd>{formatAmount(debtProjection.remainingPaymentsTotal, intlLocale)}</dd>
              </div>
              <div>
                <dt>{t('events.credit.potentialDifference')}</dt>
                <dd>{formatAmount(debtProjection.potentialDifference, intlLocale)}</dd>
              </div>
            </dl>
            {debtProjection.scheduleShortfall > 0 ? (
              <p className={styles.debtWarning}>
                {t('events.credit.scheduleShortfall', {
                  amount: formatAmount(debtProjection.scheduleShortfall, intlLocale),
                })}
              </p>
            ) : (
              <p>{t('events.credit.approximation')}</p>
            )}
          </section>
        ) : checkpoint.debt?.productType === 'credit_card' ? (
          <p className={styles.creditCardNote}>{t('events.credit.cardNoAnalysis')}</p>
        ) : null}
      </li>
    )
  }

  return (
    <Screen contentClassName={styles.eventsLayout}>
      <button aria-label={t('events.add')} className={styles.addAction} type="button" onClick={openCreate}>
        <span>{t('events.add')}</span>
        <span aria-hidden="true">+</span>
      </button>

      <section className={styles.monthSummary}>
        <div>
          <span>{t('events.incomeSummary')} · {monthLabel}</span>
          <strong>+{formatAmount(incomeTotal, intlLocale)}</strong>
        </div>
        <div>
          <span>{t('events.protectedSummary')}</span>
          <strong>−{formatAmount(protectedTotal, intlLocale)}</strong>
        </div>
      </section>

      {notice ? <p className={styles.notice}>{notice}</p> : null}

      <div className={styles.eventsLists}>
        {activeCheckpoints.length === 0 ? (
          <article className="card">
            <p>{t('events.empty')}</p>
            <Button onClick={openCreate}>{t('events.add')}</Button>
          </article>
        ) : (
          <section className={styles.eventsCard}>
            <header className={styles.eventsHeader}>
              <h2>{monthLabel}</h2>
              <span>{t('events.visibleCount', { count: activeCheckpoints.length })}</span>
            </header>
            <ul className={styles.list}>{activeCheckpoints.map(renderEvent)}</ul>
          </section>
        )}

        {archivedCheckpoints.length > 0 ? (
          <section className={styles.eventsCard}>
            <h3 className={styles.sectionTitle}>{t('events.archived')}</h3>
            <ul className={styles.list}>{archivedCheckpoints.map(renderEvent)}</ul>
          </section>
        ) : null}
      </div>

      <BottomSheetModal
        closeLabel={t('events.closeEditor')}
        open={isEditorOpen}
        title={editingId ? t('events.editTitle') : t('events.addTitle')}
        onOpenChange={setIsEditorOpen}
      >
        <form className={styles.form} onSubmit={submit}>
          <TextInput label={t('today.checkpoint.titleField')} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} />
          <TextInput inputMode="decimal" label={draft.eventType === 'credit' ? t('events.credit.monthlyPayment') : t('today.checkpoint.amount')} value={draft.amount} onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))} />
          <Select
            label={t('today.checkpoint.type')}
            options={[
              { label: t('enum.effect.inflow'), value: 'inflow' },
              { label: t('enum.effect.outflow'), value: 'outflow' },
              { label: t('events.credit.type'), value: 'credit' },
              { label: t('enum.effect.target_reserve'), value: 'target_reserve' },
            ]}
            value={draft.eventType}
            onChange={(event) => setDraft((current) => ({ ...current, eventType: event.target.value as EventDraft['eventType'] }))}
          />
          <Select
            disabled={draft.eventType === 'target_reserve' || draft.eventType === 'credit'}
            label={t('today.checkpoint.recurrence')}
            options={[
              { label: t('enum.recurrence.monthly'), value: 'monthly' },
              { label: t('enum.recurrence.none'), value: 'none' },
            ]}
            value={draft.eventType === 'target_reserve' ? 'none' : draft.eventType === 'credit' ? 'monthly' : draft.recurrence}
            onChange={(event) => setDraft((current) => ({ ...current, recurrence: event.target.value as Recurrence }))}
          />
          {(draft.recurrence === 'monthly' && draft.eventType !== 'target_reserve') || draft.eventType === 'credit' ? (
            <TextInput label={t('today.checkpoint.dayOfMonth')} max={31} min={1} type="number" value={draft.dayOfMonth} onChange={(event) => setDraft((current) => ({ ...current, dayOfMonth: event.target.value }))} />
          ) : (
            <TextInput label={t('today.checkpoint.date')} type="date" value={draft.date} onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))} />
          )}
          {draft.eventType === 'credit' ? (
            <fieldset className={styles.debtFields}>
              <legend>{t('events.credit.detailsTitle')}</legend>
              <p>{t('events.credit.detailsHint')}</p>
              <Select
                label={t('events.credit.productType')}
                options={[
                  { label: t('events.credit.loanType'), value: 'installment_loan' },
                  { label: t('events.credit.cardType'), value: 'credit_card' },
                ]}
                value={draft.debtProductType}
                onChange={(event) => setDraft((current) => ({
                  ...current,
                  debtProductType: event.target.value as DebtProductType,
                }))}
              />
              {draft.debtProductType === 'installment_loan' ? (
                <>
                  <TextInput hint={t('events.credit.payoffHint')} inputMode="decimal" label={t('events.credit.payoffAmount')} value={draft.debtPayoffAmount} onChange={(event) => setDraft((current) => ({ ...current, debtPayoffAmount: event.target.value }))} />
                  <TextInput label={t('events.credit.endDate')} type="date" value={draft.debtPlannedEndDate} onChange={(event) => setDraft((current) => ({ ...current, debtPlannedEndDate: event.target.value }))} />
                </>
              ) : (
                <p className={styles.creditCardHint}>{t('events.credit.cardHint')}</p>
              )}
            </fieldset>
          ) : null}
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
