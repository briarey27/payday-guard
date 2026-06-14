import { type FormEvent, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type {
  CheckpointEffect,
  CheckpointKind,
  CheckpointPriority,
  CheckpointStatus,
  FinancialCheckpoint,
  Recurrence,
} from '@/domain/types'
import { Screen } from '@/shared/ui/Screen'
import type { TranslateFn } from '@/shared/i18n/messages'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatAmount } from '@/shared/lib/format'
import { addDays, formatDateForDisplay, parseDateKey, todayKey } from '@/shared/lib/date'

function readNumber(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function getDayOfMonth(date: string) {
  return parseDateKey(date).getUTCDate()
}

function getCheckpointKind(effect: CheckpointEffect, priority: CheckpointPriority): CheckpointKind {
  if (effect === 'inflow') {
    return 'income'
  }

  if (effect === 'target_reserve') {
    return 'saving_goal'
  }

  return priority === 'critical' ? 'mandatory_payment' : 'bill'
}

function describeCheckpointDate(checkpoint: FinancialCheckpoint, t: TranslateFn, locale?: string) {
  if (checkpoint.recurrence === 'monthly' && checkpoint.dayOfMonth) {
    return t('today.checkpoint.monthlyOnDay', { day: checkpoint.dayOfMonth })
  }

  return checkpoint.date ? formatDateForDisplay(checkpoint.date, locale) : t('common.noDate')
}

export function TodayScreen() {
  const status = useAppStore(appStoreSelectors.status)
  const errorMessage = useAppStore(appStoreSelectors.errorMessage)
  const actionErrorMessage = useAppStore(appStoreSelectors.actionErrorMessage)
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const settings = useAppStore(appStoreSelectors.settings)
  const checkpoints = useAppStore(appStoreSelectors.financialCheckpoints)
  const affordabilityResult = useAppStore(appStoreSelectors.affordabilityResult)
  const isSaving = useAppStore(appStoreSelectors.isSaving)
  const isCheckingAffordability = useAppStore(appStoreSelectors.isCheckingAffordability)
  const addBalanceCorrection = useAppStore(appStoreSelectors.addBalanceCorrection)
  const addCheckpoint = useAppStore(appStoreSelectors.addCheckpoint)
  const updateCheckpoint = useAppStore(appStoreSelectors.updateCheckpoint)
  const saveDailyCheckIn = useAppStore(appStoreSelectors.saveDailyCheckIn)
  const addOptionalExpense = useAppStore(appStoreSelectors.addOptionalExpense)
  const simulatePurchase = useAppStore(appStoreSelectors.simulatePurchase)
  const clearAffordabilityResult = useAppStore(appStoreSelectors.clearAffordabilityResult)
  const { intlLocale, localizeMessage, t } = useI18n()

  const [setupBalance, setSetupBalance] = useState('1000')
  const [setupIncomeAmount, setSetupIncomeAmount] = useState('1000')
  const [setupIncomeDate, setSetupIncomeDate] = useState(addDays(todayKey(), 14))
  const [setupPaymentTitle, setSetupPaymentTitle] = useState(() => t('default.rent'))
  const [setupPaymentAmount, setSetupPaymentAmount] = useState('500')
  const [setupPaymentDate, setSetupPaymentDate] = useState(addDays(todayKey(), 7))
  const [setupReserveTitle, setSetupReserveTitle] = useState(() => t('default.reserveGoal'))
  const [setupReserveAmount, setSetupReserveAmount] = useState('0')
  const [setupReserveDate, setSetupReserveDate] = useState(addDays(todayKey(), 30))
  const [correctionAmount, setCorrectionAmount] = useState('')
  const [checkpointTitle, setCheckpointTitle] = useState(() => t('default.rent'))
  const [checkpointAmount, setCheckpointAmount] = useState('0')
  const [checkpointDate, setCheckpointDate] = useState(addDays(todayKey(), 7))
  const [checkpointDayOfMonth, setCheckpointDayOfMonth] = useState('1')
  const [checkpointEffect, setCheckpointEffect] = useState<CheckpointEffect>('outflow')
  const [checkpointPriority, setCheckpointPriority] = useState<CheckpointPriority>('critical')
  const [checkpointRecurrence, setCheckpointRecurrence] = useState<Recurrence>('none')
  const [checkInStatus, setCheckInStatus] = useState<'under_limit' | 'over_limit' | null>(null)
  const [checkInDelta, setCheckInDelta] = useState('0')
  const [purchaseAmount, setPurchaseAmount] = useState('0')
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null)

  const today = todayKey()
  const upcomingCheckpoints = useMemo(
    () =>
      [...checkpoints]
        .filter((checkpoint) => checkpoint.status === 'planned')
        .sort((left, right) => (left.date ?? `9999-12-${String(left.dayOfMonth ?? 31).padStart(2, '0')}`).localeCompare(
          right.date ?? `9999-12-${String(right.dayOfMonth ?? 31).padStart(2, '0')}`,
        ))
        .slice(0, 6),
    [checkpoints],
  )
  const boundaryCheckpoint = checkpoints.find(
    (checkpoint) => checkpoint.id === snapshot?.planningWindow.boundaryCheckpointId,
  )

  async function handleSetupSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(null)

    const incomeAmount = readNumber(setupIncomeAmount)
    const paymentAmount = readNumber(setupPaymentAmount)
    const reserveAmount = readNumber(setupReserveAmount)

    if (incomeAmount <= 0 || !setupIncomeDate) {
      setNotice(t('message.addNextIncome'))
      return
    }

    if (paymentAmount <= 0 || !setupPaymentTitle.trim() || !setupPaymentDate) {
      setNotice(t('message.addMandatoryPayment'))
      return
    }

    await addBalanceCorrection({
      amount: readNumber(setupBalance),
      reason: 'initial_setup',
    })

    const setupCheckpoints: Array<Parameters<typeof addCheckpoint>[0]> = [
      {
        title: t('default.nextPayday'),
        kind: 'income',
        effect: 'inflow',
        amount: incomeAmount,
        dayOfMonth: getDayOfMonth(setupIncomeDate),
        recurrence: 'monthly',
        priority: 'critical',
      },
      {
        title: setupPaymentTitle,
        kind: 'mandatory_payment',
        effect: 'outflow',
        amount: paymentAmount,
        dayOfMonth: getDayOfMonth(setupPaymentDate),
        recurrence: 'monthly',
        priority: 'critical',
      },
    ]

    if (reserveAmount > 0 && setupReserveDate) {
      setupCheckpoints.push({
        title: setupReserveTitle.trim() || t('default.reserveGoal'),
        kind: 'saving_goal',
        effect: 'target_reserve',
        amount: reserveAmount,
        date: setupReserveDate,
        recurrence: 'none',
        priority: 'high',
      })
    }

    for (const checkpoint of setupCheckpoints.sort((left, right) => (left.date ?? '').localeCompare(right.date ?? ''))) {
      await addCheckpoint(checkpoint)
    }

    setNotice(t('message.setupSaved'))
  }

  async function handleCorrectionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await addBalanceCorrection({
      amount: readNumber(correctionAmount),
      reason: 'manual_correction',
    })
    setCorrectionAmount('')
    setNotice(t('message.balanceUpdated'))
  }

  async function handleCheckpointSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = readNumber(checkpointAmount)
    const dayOfMonth = Math.trunc(readNumber(checkpointDayOfMonth))
    const recurrence = checkpointEffect === 'target_reserve' ? 'none' : checkpointRecurrence

    if (!checkpointTitle.trim() || amount <= 0) {
      setNotice(t('message.addTitleAmount'))
      return
    }

    if (recurrence === 'none' && !checkpointDate) {
      setNotice(t('message.chooseCheckpointDate'))
      return
    }

    if (recurrence === 'monthly' && (dayOfMonth < 1 || dayOfMonth > 31)) {
      setNotice(t('message.monthlyDayInvalid'))
      return
    }

    await addCheckpoint({
      title: checkpointTitle,
      kind: getCheckpointKind(checkpointEffect, checkpointPriority),
      effect: checkpointEffect,
      amount,
      date: recurrence === 'none' ? checkpointDate : undefined,
      dayOfMonth: recurrence === 'monthly' ? dayOfMonth : undefined,
      recurrence,
      priority: checkpointPriority,
    })
    setCheckpointAmount('0')
    setNotice(t('message.checkpointSaved'))
  }

  async function saveCheckIn(status: 'within_limit' | 'under_limit' | 'over_limit', deltaAmount?: number) {
    if (!snapshot) {
      return
    }

    await saveDailyCheckIn({
      date: today,
      status,
      dailyLimitSnapshot: snapshot.dailySafeLimit,
      deltaAmount,
    })
    setCheckInStatus(null)
    setCheckInDelta('0')
    setNotice(t('message.checkInSaved'))
  }

  async function handleDeltaCheckInSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!checkInStatus) {
      return
    }

    await saveCheckIn(checkInStatus, readNumber(checkInDelta))
  }

  async function handleResolveCheckpoint(checkpoint: FinancialCheckpoint, status: Exclude<CheckpointStatus, 'planned'>) {
    await updateCheckpoint({
      id: checkpoint.id,
      title: checkpoint.title,
      kind: checkpoint.kind,
      effect: checkpoint.effect,
      amount: checkpoint.amount,
      date: checkpoint.date,
      dayOfMonth: checkpoint.dayOfMonth,
      recurrence: checkpoint.recurrence,
      priority: checkpoint.priority,
      status,
    })
    setNotice(t('message.checkpointMarked', { status: t(`enum.status.${status}`) }))
  }

  async function handleRescheduleCheckpoint(checkpoint: FinancialCheckpoint) {
    const nextDate = rescheduleDates[checkpoint.id] ?? addDays(today, 1)

    if (!nextDate) {
      return
    }

    await updateCheckpoint({
      id: checkpoint.id,
      title: checkpoint.title,
      kind: checkpoint.kind,
      effect: checkpoint.effect,
      amount: checkpoint.amount,
      date: nextDate,
      dayOfMonth: undefined,
      recurrence: 'none',
      priority: checkpoint.priority,
      status: 'planned',
    })
    setRescheduleDates((current) => ({ ...current, [checkpoint.id]: '' }))
    setNotice(t('message.checkpointRescheduled'))
  }

  async function handlePurchaseSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = readNumber(purchaseAmount)

    if (amount <= 0) {
      setNotice(t('message.purchaseAmountRequired'))
      return
    }

    await simulatePurchase({ amount })
  }

  async function handleSavePurchase() {
    if (!affordabilityResult) {
      return
    }

    await addOptionalExpense({
      amount: affordabilityResult.amount,
      dateTime: `${affordabilityResult.date}T23:59:59.999Z`,
      necessity: 'optional',
      note: 'Saved from affordability check',
    })
    clearAffordabilityResult()
    setPurchaseAmount('0')
    setNotice(t('message.purchaseSaved'))
  }

  if (status === 'loading' || status === 'idle') {
    return <div className="card">{t('common.loadingLocalData')}</div>
  }

  if (status === 'error') {
    return <div className="card">{errorMessage ? localizeMessage(errorMessage) : t('status.loadError')}</div>
  }

  if (!settings || !snapshot) {
    return <div className="card">{t('common.loadingLocalData')}</div>
  }

  if (snapshot.setupIncomplete) {
    return (
      <Screen title={t('screen.setup.title')} subtitle={t('screen.setup.subtitle')}>
        <form className="card form-grid" onSubmit={handleSetupSubmit}>
          <label>
            {t('today.setup.currentBalance')}
            <input value={setupBalance} inputMode="decimal" onChange={(event) => setSetupBalance(event.target.value)} />
          </label>
          <label>
            {t('today.setup.incomeAmount')}
            <input value={setupIncomeAmount} inputMode="decimal" onChange={(event) => setSetupIncomeAmount(event.target.value)} />
          </label>
          <label>
            {t('today.setup.incomeDate')}
            <input type="date" value={setupIncomeDate} onChange={(event) => setSetupIncomeDate(event.target.value)} />
          </label>
          <label>
            {t('today.setup.paymentTitle')}
            <input value={setupPaymentTitle} onChange={(event) => setSetupPaymentTitle(event.target.value)} />
          </label>
          <label>
            {t('today.setup.paymentAmount')}
            <input value={setupPaymentAmount} inputMode="decimal" onChange={(event) => setSetupPaymentAmount(event.target.value)} />
          </label>
          <label>
            {t('today.setup.paymentDate')}
            <input type="date" value={setupPaymentDate} onChange={(event) => setSetupPaymentDate(event.target.value)} />
          </label>
          <label>
            {t('today.setup.reserveTitle')}
            <input value={setupReserveTitle} onChange={(event) => setSetupReserveTitle(event.target.value)} />
          </label>
          <label>
            {t('today.setup.reserveAmount')}
            <input value={setupReserveAmount} inputMode="decimal" onChange={(event) => setSetupReserveAmount(event.target.value)} />
          </label>
          <label>
            {t('today.setup.reserveDate')}
            <input type="date" value={setupReserveDate} onChange={(event) => setSetupReserveDate(event.target.value)} />
          </label>
          <button className="action-button" disabled={isSaving} type="submit">
            {isSaving ? t('common.saving') : t('today.setup.save')}
          </button>
          {notice ? <p className="notice notice--warning">{notice}</p> : null}
          {actionErrorMessage ? <p className="form-error">{localizeMessage(actionErrorMessage)}</p> : null}
        </form>
      </Screen>
    )
  }

  return (
    <Screen
      title={t('screen.today.title')}
      subtitle={t('screen.today.subtitle')}
      aside={<Link className="ghost-button" to="/forecast">{t('nav.forecast')}</Link>}
    >
      <article className="hero-card">
        <p className="hero-card__label">{t('today.hero.label')}</p>
        <p className="hero-card__value">{formatAmount(snapshot.dailySafeLimit, intlLocale)}</p>
        <div className="hero-card__meta">
          <span>{snapshot.planningWindow.mode}</span>
          <span>{t('today.hero.until', { date: formatDateForDisplay(snapshot.planningWindow.endDate, intlLocale) })}</span>
          <span>{t('today.hero.spendDays', { count: snapshot.divisor })}</span>
        </div>
        <span className={`risk-pill risk-pill--${snapshot.riskLevel}`}>{t(`enum.riskLevel.${snapshot.riskLevel}`)}</span>
      </article>

      {snapshot.recurringMonthly.shortfall > 0 ? (
        <article className="monthly-shortfall-alert">
          <p className="eyebrow">{t('today.monthlyShortfall.eyebrow')}</p>
          <h3>{t('today.monthlyShortfall.title', {
            amount: formatAmount(snapshot.recurringMonthly.shortfall, intlLocale),
          })}</h3>
          <p>{t('today.monthlyShortfall.body')}</p>
          <dl className="monthly-shortfall-alert__numbers">
            <div>
              <dt>{t('today.monthlyShortfall.income')}</dt>
              <dd>{formatAmount(snapshot.recurringMonthly.incomeTotal, intlLocale)}</dd>
            </div>
            <div>
              <dt>{t('today.monthlyShortfall.payments')}</dt>
              <dd>{formatAmount(snapshot.recurringMonthly.outflowTotal + snapshot.recurringMonthly.targetReserveTotal, intlLocale)}</dd>
            </div>
          </dl>
        </article>
      ) : null}

      <section className="card-grid">
        <article className="card">
          <p className="eyebrow">{t('today.balance.eyebrow')}</p>
          <h3>{formatAmount(snapshot.currentBalance, intlLocale)}</h3>
          <p>{t('today.balance.confidence', { confidence: t(`enum.balanceConfidence.${snapshot.balanceConfidence}`) })}</p>
        </article>
        <article className="card">
          <p className="eyebrow">{t('today.protected.eyebrow')}</p>
          <h3>{formatAmount(snapshot.protectedAmount, intlLocale)}</h3>
          <p>{t('today.protected.minimumSurplus', { amount: formatAmount(snapshot.minProjectedSurplus, intlLocale) })}</p>
        </article>
      </section>

      <article className="card">
        <p className="eyebrow">{t('today.planningTarget.eyebrow')}</p>
        <h3>{boundaryCheckpoint?.title ?? (snapshot.planningWindow.nextInflowDate ? t('today.planningTarget.nextIncome') : t('today.planningTarget.fallback'))}</h3>
        <p>{t('today.planningTarget.windowEnds', { date: formatDateForDisplay(snapshot.planningWindow.endDate, intlLocale) })}</p>
        {snapshot.activeTargetReserve ? (
          <p>{t('today.planningTarget.protectedReserve', { amount: formatAmount(snapshot.activeTargetReserve.amount, intlLocale) })}</p>
        ) : null}
      </article>

      {snapshot.dangerReasons.length > 0 || snapshot.warningReasons.length > 0 ? (
        <article className="card">
          <p className="eyebrow">{t('today.attention.eyebrow')}</p>
          {[...snapshot.dangerReasons, ...snapshot.warningReasons].map((reason) => (
            <p key={reason}>{localizeMessage(reason)}</p>
          ))}
        </article>
      ) : null}

      {snapshot.overduePlannedOutflows.length > 0 ? (
        <article className="card">
          <p className="eyebrow">{t('today.overdue.eyebrow')}</p>
          <h3>{t('today.overdue.title')}</h3>
          <ul className="plain-list">
            {snapshot.overduePlannedOutflows.map((occurrence) => (
              <li key={occurrence.id}>
                <strong>{occurrence.title}</strong>
                <span>{t('today.overdue.amountLine', {
                  amount: formatAmount(occurrence.amount, intlLocale),
                  date: formatDateForDisplay(occurrence.date, intlLocale),
                })}</span>
                <div className="action-row">
                  <button className="ghost-button" type="button" onClick={() => void handleResolveCheckpoint(occurrence.source, 'completed')}>{t('common.completed')}</button>
                  <button className="ghost-button" type="button" onClick={() => void handleResolveCheckpoint(occurrence.source, 'skipped')}>{t('common.skipped')}</button>
                  <button className="ghost-button" type="button" onClick={() => void handleResolveCheckpoint(occurrence.source, 'archived')}>{t('common.archived')}</button>
                </div>
                <div className="inline-controls">
                  <input
                    aria-label={`New date for ${occurrence.title}`}
                    type="date"
                    value={rescheduleDates[occurrence.checkpointId] ?? addDays(today, 1)}
                    onChange={(event) => setRescheduleDates((current) => ({
                      ...current,
                      [occurrence.checkpointId]: event.target.value,
                    }))}
                  />
                  <button className="ghost-button" type="button" onClick={() => void handleRescheduleCheckpoint(occurrence.source)}>
                    {t('common.reschedule')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </article>
      ) : null}

      <form className="card form-grid" onSubmit={handleDeltaCheckInSubmit}>
        <p className="eyebrow">{t('today.checkIn.eyebrow')}</p>
        <h3>{t('today.checkIn.title')}</h3>
        <div className="segmented-actions">
          <button className="action-button" disabled={isSaving} type="button" onClick={() => void saveCheckIn('within_limit')}>
            {t('today.checkIn.within')}
          </button>
          <button className="ghost-button" type="button" onClick={() => setCheckInStatus('under_limit')}>
            {t('today.checkIn.under')}
          </button>
          <button className="ghost-button" type="button" onClick={() => setCheckInStatus('over_limit')}>
            {t('today.checkIn.over')}
          </button>
        </div>
        {checkInStatus ? (
          <label>
            {checkInStatus === 'under_limit' ? t('today.checkIn.deltaLess') : t('today.checkIn.deltaOver')}
            <input value={checkInDelta} inputMode="decimal" onChange={(event) => setCheckInDelta(event.target.value)} />
          </label>
        ) : null}
        {checkInStatus ? (
          <>
            <div className="segmented-actions">
              {[5, 10, 25, 50].map((amount) => (
                <button className="ghost-button" key={amount} type="button" onClick={() => setCheckInDelta(String(amount))}>
                  {formatAmount(amount, intlLocale)}
                </button>
              ))}
            </div>
            <button className="action-button" disabled={isSaving} type="submit">{t('today.checkIn.save')}</button>
          </>
        ) : null}
      </form>

      <form className="card form-grid" onSubmit={handleCorrectionSubmit}>
        <p className="eyebrow">{t('today.correction.eyebrow')}</p>
        <h3>{t('today.correction.title')}</h3>
        <input placeholder={t('today.correction.placeholder')} value={correctionAmount} inputMode="decimal" onChange={(event) => setCorrectionAmount(event.target.value)} />
        <button className="action-button" disabled={isSaving} type="submit">{t('today.correction.update')}</button>
      </form>

      <form className="card form-grid" onSubmit={handlePurchaseSubmit}>
        <p className="eyebrow">{t('today.affordability.eyebrow')}</p>
        <h3>{t('today.affordability.title')}</h3>
        <input value={purchaseAmount} inputMode="decimal" onChange={(event) => setPurchaseAmount(event.target.value)} />
        <button className="action-button" disabled={isCheckingAffordability} type="submit">
          {isCheckingAffordability ? t('common.checking') : t('form.runCheck')}
        </button>
        {affordabilityResult ? (
          <div className={`notice notice--${affordabilityResult.isTechnicallyAffordable ? 'safe' : 'danger'}`}>
            <strong>{affordabilityResult.isTechnicallyAffordable ? t('today.affordability.technicallyAffordable') : t('today.affordability.notAffordable')}</strong>
            <p>{localizeMessage(affordabilityResult.message)}</p>
            <p>{t('today.affordability.newLimit', { amount: formatAmount(affordabilityResult.dailyLimitAfterPurchase, intlLocale) })}</p>
            {affordabilityResult.isPracticallyDangerous ? <p>{t('today.affordability.practicalWarning')}</p> : null}
            <button className="ghost-button" onClick={handleSavePurchase} type="button">{t('today.affordability.saveAsExpense')}</button>
          </div>
        ) : null}
      </form>

      <form className="card form-grid" onSubmit={handleCheckpointSubmit}>
        <p className="eyebrow">{t('today.checkpoint.eyebrow')}</p>
        <h3>{t('today.checkpoint.title')}</h3>
        <label>
          {t('today.checkpoint.titleField')}
          <input value={checkpointTitle} onChange={(event) => setCheckpointTitle(event.target.value)} />
        </label>
        <label>
          {t('today.checkpoint.amount')}
          <input value={checkpointAmount} inputMode="decimal" onChange={(event) => setCheckpointAmount(event.target.value)} />
        </label>
        <label>
          {t('today.checkpoint.type')}
          <select value={checkpointEffect} onChange={(event) => setCheckpointEffect(event.target.value as CheckpointEffect)}>
            <option value="outflow">{t('enum.effect.outflow')}</option>
            <option value="inflow">{t('enum.effect.inflow')}</option>
            <option value="target_reserve">{t('enum.effect.target_reserve')}</option>
          </select>
        </label>
        <label>
          {t('today.checkpoint.recurrence')}
          <select
            disabled={checkpointEffect === 'target_reserve'}
            value={checkpointEffect === 'target_reserve' ? 'none' : checkpointRecurrence}
            onChange={(event) => setCheckpointRecurrence(event.target.value as Recurrence)}
          >
            <option value="none">{t('enum.recurrence.none')}</option>
            <option value="monthly">{t('enum.recurrence.monthly')}</option>
          </select>
        </label>
        {checkpointRecurrence === 'monthly' && checkpointEffect !== 'target_reserve' ? (
          <label>
            {t('today.checkpoint.dayOfMonth')}
            <input
              max={31}
              min={1}
              type="number"
              value={checkpointDayOfMonth}
              onChange={(event) => setCheckpointDayOfMonth(event.target.value)}
            />
          </label>
        ) : (
          <label>
            {t('today.checkpoint.date')}
            <input type="date" value={checkpointDate} onChange={(event) => setCheckpointDate(event.target.value)} />
          </label>
        )}
        <label>
          {t('today.checkpoint.priority')}
          <select value={checkpointPriority} onChange={(event) => setCheckpointPriority(event.target.value as CheckpointPriority)}>
            <option value="critical">{t('enum.priority.critical')}</option>
            <option value="high">{t('enum.priority.high')}</option>
            <option value="normal">{t('enum.priority.normal')}</option>
          </select>
        </label>
        <button className="action-button" disabled={isSaving} type="submit">{t('today.checkpoint.save')}</button>
      </form>

      <article className="card">
        <p className="eyebrow">{t('today.upcoming.eyebrow')}</p>
        {upcomingCheckpoints.length === 0 ? (
          <p>{t('today.upcoming.empty')}</p>
        ) : (
          <ul className="plain-list">
            {upcomingCheckpoints.map((checkpoint) => (
              <li key={checkpoint.id}>
                <strong>{checkpoint.title}</strong>
                <span>{describeCheckpointDate(checkpoint, t, intlLocale)}</span>
                <span>{formatAmount(checkpoint.amount, intlLocale)}</span>
              </li>
            ))}
          </ul>
        )}
      </article>

      {notice ? <p className="notice notice--safe">{notice}</p> : null}
      {actionErrorMessage ? <p className="notice notice--danger">{localizeMessage(actionErrorMessage)}</p> : null}
    </Screen>
  )
}
