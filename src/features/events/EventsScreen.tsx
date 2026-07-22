import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { calculateDebtProjection } from '@/domain/debt-analysis'
import { getGoalContributionProgress, isSavingsGoal } from '@/domain/goal-contributions'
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
import { Badge, type BadgeTone } from '@/shared/ui/Badge'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { Icon, type IconName } from '@/shared/ui/Icon'
import { IconButton } from '@/shared/ui/IconButton'
import { Inline } from '@/shared/ui/Inline'
import { Notice } from '@/shared/ui/Notice'
import { Screen } from '@/shared/ui/Screen'
import { ScrollArea } from '@/shared/ui/ScrollArea'
import { Select } from '@/shared/ui/Select'
import { Stack } from '@/shared/ui/Stack'
import { Card, Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { TransientNotice } from '@/shared/ui/TransientNotice'
import { Typography, type TypographyTone } from '@/shared/ui/Typography'

import styles from './EventsScreen.module.css'

interface EventDraft {
  amount: string
  date: string
  dayOfMonth: string
  debtPayoffAmount: string
  debtPlannedEndDate: string
  debtProductType: DebtProductType
  eventType: CheckpointEffect | 'credit'
  goalInitialSavedAmount: string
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
  goalInitialSavedAmount: '0',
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
    goalInitialSavedAmount: String(checkpoint.goal?.initialSavedAmount ?? 0),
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

function getEventIcon(checkpoint: FinancialCheckpoint): IconName {
  if (checkpoint.effect === 'target_reserve') {
    return 'target'
  }

  return checkpoint.effect === 'inflow' ? 'arrow-in' : 'arrow-out'
}

function getEventBadgeTone(checkpoint: FinancialCheckpoint): BadgeTone {
  if (checkpoint.effect === 'inflow') {
    return 'inflow'
  }

  if (checkpoint.effect === 'target_reserve') {
    return 'accent'
  }

  return 'outflow'
}

function getAmountTone(checkpoint: FinancialCheckpoint): TypographyTone {
  if (checkpoint.effect === 'inflow') {
    return 'success'
  }

  return checkpoint.effect === 'outflow' ? 'warning' : 'default'
}

export function EventsScreen() {
  const checkpoints = useAppStore(appStoreSelectors.financialCheckpoints)
  const settings = useAppStore(appStoreSelectors.settings)
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const occurrenceResolutions = useAppStore(appStoreSelectors.checkpointOccurrenceResolutions)
  const addCheckpoint = useAppStore(appStoreSelectors.addCheckpoint)
  const updateCheckpoint = useAppStore(appStoreSelectors.updateCheckpoint)
  const deleteCheckpoint = useAppStore(appStoreSelectors.deleteCheckpoint)
  const resolveGoalContribution = useAppStore(appStoreSelectors.resolveGoalContribution)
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
  const recurringCheckpoints = activeCheckpoints.filter((checkpoint) => checkpoint.recurrence === 'monthly')
  const incomeTotal = recurringCheckpoints.reduce(
    (total, checkpoint) => total + (checkpoint.effect === 'inflow' ? checkpoint.amount : 0),
    0,
  )
  const paymentTotal = recurringCheckpoints.reduce(
    (total, checkpoint) => total + (checkpoint.effect === 'outflow' ? checkpoint.amount : 0),
    0,
  )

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
    const goalInitialSavedAmount = Number(draft.goalInitialSavedAmount)

    if (
      draft.eventType === 'target_reserve' &&
      (
        !Number.isFinite(goalInitialSavedAmount) ||
        goalInitialSavedAmount < 0 ||
        goalInitialSavedAmount > amount
      )
    ) {
      setNotice(t('events.goal.initialSavedInvalid'))
      return
    }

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
      ...(draft.eventType === 'target_reserve' ? {
        goal: { initialSavedAmount: goalInitialSavedAmount },
      } : {}),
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
      goal: checkpoint.goal,
      date: checkpoint.date,
      dayOfMonth: checkpoint.dayOfMonth,
      recurrence: checkpoint.recurrence,
      status: archived ? 'archived' : 'planned',
    })
  }

  async function resolveContribution(checkpoint: FinancialCheckpoint, status: 'completed' | 'skipped') {
    await resolveGoalContribution({ goalId: checkpoint.id, status })
    setNotice(status === 'completed'
      ? t('events.goal.contributionCompleted')
      : t('events.goal.contributionSkipped'))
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
        calculationMode: settings.calculationMode,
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
    const goalProgress = isSavingsGoal(checkpoint)
      ? getGoalContributionProgress(checkpoint, occurrenceResolutions)
      : null
    const goalPlan = snapshot?.activeGoalContribution?.goalId === checkpoint.id
      ? snapshot.activeGoalContribution
      : null

    return (
      <li className={styles.listItem} key={checkpoint.id}>
        <Surface className={styles.eventRow} padding="sm" radius="none">
          <Badge
            className={styles.eventIcon}
            size="md"
            tone={getEventBadgeTone(checkpoint)}
          >
            <Icon name={getEventIcon(checkpoint)} size="md" />
          </Badge>
          <Stack className={styles.eventMain} gap="none">
            <Typography as="strong" size="body" truncate weight="semibold">{checkpoint.title}</Typography>
            <Typography as="span" size="caption" tone="muted" truncate>{effectLabel} · {date}</Typography>
            {settings?.activePlanningTargetId === checkpoint.id ? (
              <Badge size="sm" tone="success">{t('settings.activeTargetSuffix')}</Badge>
            ) : null}
          </Stack>
          <Typography
            as="span"
            className={styles.amount}
            numeric
            size="body"
            tone={getAmountTone(checkpoint)}
            weight="semibold"
          >
            {checkpoint.effect === 'inflow' ? '+' : checkpoint.effect === 'outflow' ? '−' : ''}
            {formatAmount(checkpoint.amount, intlLocale)}
          </Typography>
          <Inline className={styles.actions} gap="none" justify="end">
            <IconButton label={t('events.edit')} name="edit" size="sm" onClick={() => openEdit(checkpoint)} />
            <IconButton
              label={checkpoint.status === 'archived' ? t('events.restore') : t('common.archived')}
              name="archive"
              size="sm"
              onClick={() => void setArchived(checkpoint, checkpoint.status !== 'archived')}
            />
            <IconButton label={t('common.delete')} name="delete" size="sm" variant="danger" onClick={() => void remove(checkpoint)} />
          </Inline>
          {debtProjection ? (
            <Surface
              aria-label={t('events.credit.detailsTitle')}
              as="section"
              className={styles.debtInsight}
              padding="sm"
              radius="sm"
              tone="soft"
            >
              <Inline gap="sm" justify="between">
                <Typography as="strong" size="body" weight="semibold">{t('events.credit.detailsTitle')}</Typography>
                <Badge size="sm" tone="neutral">{t('events.credit.noRating')}</Badge>
              </Inline>
              <dl className={styles.debtFacts}>
                <Surface padding="sm" radius="sm">
                  <Typography as="dt" size="caption" tone="muted">{t('events.credit.payoffAmount')}</Typography>
                  <Typography as="dd" numeric size="body" weight="semibold">{formatAmount(debtProjection.payoffAmount, intlLocale)}</Typography>
                </Surface>
                <Surface padding="sm" radius="sm">
                  <Typography as="dt" size="caption" tone="muted">{t('events.credit.remainingPayments')}</Typography>
                  <Typography as="dd" numeric size="body" weight="semibold">{debtProjection.remainingPaymentCount}</Typography>
                </Surface>
                <Surface padding="sm" radius="sm">
                  <Typography as="dt" size="caption" tone="muted">{t('events.credit.remainingTotal')}</Typography>
                  <Typography as="dd" numeric size="body" weight="semibold">{formatAmount(debtProjection.remainingPaymentsTotal, intlLocale)}</Typography>
                </Surface>
                <Surface padding="sm" radius="sm">
                  <Typography as="dt" size="caption" tone="muted">{t('events.credit.potentialDifference')}</Typography>
                  <Typography as="dd" numeric size="body" weight="semibold">{formatAmount(debtProjection.potentialDifference, intlLocale)}</Typography>
                </Surface>
              </dl>
              <Notice role={debtProjection.scheduleShortfall > 0 ? 'alert' : 'note'} tone={debtProjection.scheduleShortfall > 0 ? 'warning' : 'neutral'}>
                <Typography as="p" size="caption">
                  {debtProjection.scheduleShortfall > 0
                    ? t('events.credit.scheduleShortfall', {
                        amount: formatAmount(debtProjection.scheduleShortfall, intlLocale),
                      })
                    : t('events.credit.approximation')}
                </Typography>
              </Notice>
            </Surface>
          ) : checkpoint.debt?.productType === 'credit_card' ? (
            <Notice className={styles.fullRow} role="note">
              <Typography as="p" size="caption">{t('events.credit.cardNoAnalysis')}</Typography>
            </Notice>
          ) : goalProgress ? (
            <Surface
              aria-label={t('events.goal.progressSection', { title: checkpoint.title })}
              as="section"
              className={styles.goalProgress}
              padding="sm"
              radius="sm"
              tone="soft"
            >
              <Inline gap="sm" justify="between">
                <Typography as="strong" size="body" weight="semibold">
                  {t('events.goal.savedOfTarget', {
                    saved: formatAmount(goalProgress.savedAmount, intlLocale),
                    target: formatAmount(checkpoint.amount, intlLocale),
                  })}
                </Typography>
                <Typography as="span" numeric size="caption" tone="muted">
                  {goalProgress.progressPercent}%
                </Typography>
              </Inline>
              <progress
                aria-label={t('events.goal.progressLabel', { title: checkpoint.title })}
                className={styles.progressBar}
                max={checkpoint.amount}
                value={goalProgress.savedAmount}
              />
              {goalPlan ? (
                <Stack gap="sm">
                  <Inline gap="sm" justify="between">
                    <Typography as="span" size="caption" tone="muted">
                      {goalPlan.status === 'complete'
                        ? t('events.goal.complete')
                        : goalPlan.status === 'completed'
                          ? t('events.goal.contributionDone', { amount: formatAmount(goalPlan.contributionAmount, intlLocale) })
                          : goalPlan.status === 'skipped'
                            ? t('events.goal.contributionSkippedThisMonth')
                            : t('events.goal.contributionPlan', {
                                amount: formatAmount(goalPlan.contributionAmount, intlLocale),
                                date: goalPlan.contributionDate
                                  ? formatDateForDisplay(goalPlan.contributionDate, intlLocale)
                                  : t('common.noDate'),
                              })}
                    </Typography>
                    {goalPlan.status !== 'complete' ? (
                      <Badge
                        size="sm"
                        tone={goalPlan.difficulty === 'unfunded' ? 'danger' : goalPlan.difficulty === 'hard' ? 'warning' : 'success'}
                      >
                        {t(`events.goal.difficulty.${goalPlan.difficulty}`)}
                      </Badge>
                    ) : null}
                  </Inline>
                  {(goalPlan.status === 'planned' || goalPlan.status === 'overdue') ? (
                    <Inline className={styles.goalActions} gap="sm">
                      <Button loading={isSaving} size="sm" variant="accent" onClick={() => void resolveContribution(checkpoint, 'completed')}>
                        {t('events.goal.savedAction')}
                      </Button>
                      <Button disabled={isSaving} size="sm" variant="ghost" onClick={() => void resolveContribution(checkpoint, 'skipped')}>
                        {t('events.goal.skipAction')}
                      </Button>
                    </Inline>
                  ) : null}
                </Stack>
              ) : null}
            </Surface>
          ) : null}
        </Surface>
      </li>
    )
  }

  return (
    <Screen contentClassName={styles.eventsLayout}>
      <Button fullWidth size="lg" variant="accent" onClick={openCreate}>
        <Typography as="span" size="label" weight="semibold">{t('events.add')}</Typography>
        <Icon name="plus" size="md" />
      </Button>

      <Surface as="section" className={styles.monthSummary} padding="md" tone="accent">
        <Stack gap="xs">
          <Typography as="span" caps size="caption" weight="semibold">{t('events.monthlyIncomeSummary')}</Typography>
          <Typography as="strong" numeric size="title" weight="bold">+{formatAmount(incomeTotal, intlLocale)}</Typography>
        </Stack>
        <Stack align="end" className={styles.paymentSummary} gap="xs">
          <Typography as="span" caps size="caption" weight="semibold">{t('events.monthlyPaymentSummary')}</Typography>
          <Typography as="strong" numeric size="title" weight="bold">−{formatAmount(paymentTotal, intlLocale)}</Typography>
        </Stack>
      </Surface>

      <TransientNotice message={notice} onDismiss={() => setNotice(null)} />

      <ScrollArea className={styles.eventsLists}>
        {activeCheckpoints.length === 0 ? (
          <Card className={styles.emptyState}>
            <Typography as="p" size="body" tone="muted">{t('events.empty')}</Typography>
            <Button onClick={openCreate}>
              <Typography as="span" size="body" tone="inverse" weight="semibold">{t('events.add')}</Typography>
            </Button>
          </Card>
        ) : (
          <Card className={styles.eventsCard}>
            <header className={styles.eventsHeader}>
              <Typography as="h2" className={styles.monthTitle} size="title" weight="bold">{t('events.activeTitle')}</Typography>
              <Badge size="sm" tone="neutral">{t('events.visibleCount', { count: activeCheckpoints.length })}</Badge>
            </header>
            <ul className={styles.list}>{activeCheckpoints.map(renderEvent)}</ul>
          </Card>
        )}

        {archivedCheckpoints.length > 0 ? (
          <Card className={styles.eventsCard}>
            <Typography as="h3" caps size="caption" tone="muted" weight="semibold">{t('events.archived')}</Typography>
            <ul className={styles.list}>{archivedCheckpoints.map(renderEvent)}</ul>
          </Card>
        ) : null}
      </ScrollArea>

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
          {draft.eventType === 'target_reserve' ? (
            <TextInput
              hint={t('events.goal.initialSavedHint')}
              inputMode="decimal"
              label={t('events.goal.initialSaved')}
              min={0}
              type="number"
              value={draft.goalInitialSavedAmount}
              onChange={(event) => setDraft((current) => ({ ...current, goalInitialSavedAmount: event.target.value }))}
            />
          ) : null}
          {draft.eventType === 'credit' ? (
            <fieldset className={styles.debtFields}>
              <Typography as="legend" size="body" weight="semibold">{t('events.credit.detailsTitle')}</Typography>
              <Surface padding="md" radius="md" tone="soft">
                <Stack gap="md">
                  <Typography as="p" size="caption" tone="muted">{t('events.credit.detailsHint')}</Typography>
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
                    <Notice role="note">
                      <Typography as="p" size="caption">{t('events.credit.cardHint')}</Typography>
                    </Notice>
                  )}
                </Stack>
              </Surface>
            </fieldset>
          ) : null}
          {notice ? (
            <Notice role="alert" tone="danger">
              <Typography as="p" size="body">{notice}</Typography>
            </Notice>
          ) : null}
          <Stack gap="sm">
            <Button fullWidth loading={isSaving} type="submit">
              <Typography as="span" size="body" tone="inverse" weight="semibold">
                {editingId ? t('events.saveChanges') : t('events.create')}
              </Typography>
            </Button>
            <Button fullWidth variant="ghost" onClick={() => setIsEditorOpen(false)}>
              <Typography as="span" size="body" weight="semibold">{t('today.checkIn.cancel')}</Typography>
            </Button>
          </Stack>
        </form>
      </BottomSheetModal>
    </Screen>
  )
}
