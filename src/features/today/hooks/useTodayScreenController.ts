import { type FormEvent, useEffect, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type {
  CashMovementDirection,
  CheckpointEffect,
  CheckpointStatus,
  FinancialCheckpoint,
  Recurrence,
} from '@/domain/types'
import { getNextUnresolvedMonthlyOccurrenceDate } from '@/domain/checkpoint-occurrences'
import { SYSTEM_CATEGORIES } from '@/domain/constants'
import {
  getDetailedDayExpenseSummaryAfterCorrection,
  getExpenseNecessity,
} from '@/domain/expenses'
import { useI18n } from '@/shared/i18n/useI18n'
import { addDays, todayKey } from '@/shared/lib/date'
import {
  SETUP_COMPLETED_MILESTONE_ID,
  SETUP_COMPLETED_MILESTONE_VERSION,
} from '@/shared/guidance'
import {
  getCheckpointKind,
  getDayOfMonth,
  getNextCheckpointOccurrenceDate,
  getPlanIssueSummary,
  getUpcomingPlannedCheckpoints,
  readNumber,
} from '@/features/today/lib/today-screen-model'

type DeltaCheckInStatus = 'under_limit' | 'over_limit' | null

export function useTodayScreenController() {
  const appStatus = useAppStore(appStoreSelectors.status)
  const errorMessage = useAppStore(appStoreSelectors.errorMessage)
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const settings = useAppStore(appStoreSelectors.settings)
  const checkpoints = useAppStore(appStoreSelectors.financialCheckpoints)
  const dailyCheckIns = useAppStore(appStoreSelectors.dailyCheckIns)
  const optionalExpenses = useAppStore(appStoreSelectors.optionalExpenses)
  const balanceCorrections = useAppStore(appStoreSelectors.balanceCorrections)
  const categories = useAppStore(appStoreSelectors.categories)
  const occurrenceResolutions = useAppStore(appStoreSelectors.checkpointOccurrenceResolutions)
  const affordabilityResult = useAppStore(appStoreSelectors.affordabilityResult)
  const isSaving = useAppStore(appStoreSelectors.isSaving)
  const isCheckingAffordability = useAppStore(appStoreSelectors.isCheckingAffordability)
  const addBalanceCorrection = useAppStore(appStoreSelectors.addBalanceCorrection)
  const refresh = useAppStore(appStoreSelectors.refresh)
  const addCashMovement = useAppStore(appStoreSelectors.addCashMovement)
  const addCheckpoint = useAppStore(appStoreSelectors.addCheckpoint)
  const updateCheckpoint = useAppStore(appStoreSelectors.updateCheckpoint)
  const resolveCheckpointOccurrence = useAppStore(appStoreSelectors.resolveCheckpointOccurrence)
  const saveDailyCheckIn = useAppStore(appStoreSelectors.saveDailyCheckIn)
  const addOptionalExpense = useAppStore(appStoreSelectors.addOptionalExpense)
  const simulatePurchase = useAppStore(appStoreSelectors.simulatePurchase)
  const clearAffordabilityResult = useAppStore(appStoreSelectors.clearAffordabilityResult)
  const recordGuidanceProgress = useAppStore(appStoreSelectors.recordGuidanceProgress)
  const { intlLocale, localizeMessage, t, translateCategoryName } = useI18n()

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
  const [checkpointRecurrence, setCheckpointRecurrence] = useState<Recurrence>('none')
  const [checkInStatus, setCheckInStatus] = useState<DeltaCheckInStatus>(null)
  const [checkInDelta, setCheckInDelta] = useState('0')
  const [isEditingCheckIn, setIsEditingCheckIn] = useState(false)
  const [purchaseAmount, setPurchaseAmount] = useState('0')
  const [cashMovementDirection, setCashMovementDirection] = useState<CashMovementDirection | null>(null)
  const [cashMovementAmount, setCashMovementAmount] = useState('')
  const [cashMovementNote, setCashMovementNote] = useState('')
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null)

  const today = todayKey()

  useEffect(() => {
    const now = new Date()
    const nextLocalDay = new Date(now)
    nextLocalDay.setHours(24, 0, 0, 25)
    const timeout = window.setTimeout(() => {
      void refresh()
    }, nextLocalDay.getTime() - now.getTime())

    return () => window.clearTimeout(timeout)
  }, [refresh, today])

  const todayCheckIn = useMemo(
    () => dailyCheckIns.find((checkIn) => checkIn.date === today) ?? null,
    [dailyCheckIns, today],
  )
  const detailedDaySummary = useMemo(
    () => getDetailedDayExpenseSummaryAfterCorrection(
        optionalExpenses,
        balanceCorrections,
        today,
        snapshot?.dailySafeLimit ?? 0,
      ),
    [balanceCorrections, optionalExpenses, snapshot?.dailySafeLimit, today],
  )
  const detailedCategories = useMemo(() => {
    const categoryById = new Map(categories.map((category) => [category.id, category]))
    return SYSTEM_CATEGORIES.flatMap((category) => {
      const storedCategory = categoryById.get(category.id)
      return storedCategory ? [storedCategory] : []
    })
  }, [categories])
  const upcomingCheckpoints = useMemo(
    () => getUpcomingPlannedCheckpoints(checkpoints, occurrenceResolutions, today),
    [checkpoints, occurrenceResolutions, today],
  )
  const planIssue = useMemo(
    () => getPlanIssueSummary(snapshot, checkpoints),
    [checkpoints, snapshot],
  )
  const boundaryCheckpoint = useMemo(
    () => checkpoints.find((checkpoint) => checkpoint.id === snapshot?.planningWindow.boundaryCheckpointId),
    [checkpoints, snapshot?.planningWindow.boundaryCheckpointId],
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
      },
      {
        title: setupPaymentTitle,
        kind: 'mandatory_payment',
        effect: 'outflow',
        amount: paymentAmount,
        dayOfMonth: getDayOfMonth(setupPaymentDate),
        recurrence: 'monthly',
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
      })
    }

    for (const checkpoint of setupCheckpoints.sort((left, right) => (left.date ?? '').localeCompare(right.date ?? ''))) {
      await addCheckpoint(checkpoint)
    }

    await recordGuidanceProgress({
      campaignId: SETUP_COMPLETED_MILESTONE_ID,
      version: SETUP_COMPLETED_MILESTONE_VERSION,
      status: 'completed',
    })
    setNotice(null)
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
      kind: getCheckpointKind(checkpointEffect),
      effect: checkpointEffect,
      amount,
      date: recurrence === 'none' ? checkpointDate : undefined,
      dayOfMonth: recurrence === 'monthly' ? dayOfMonth : undefined,
      recurrence,
    })
    setCheckpointAmount('0')
    setNotice(t('message.checkpointSaved'))
  }

  async function saveCheckIn(status: 'within_limit' | 'under_limit' | 'over_limit', deltaAmount?: number) {
    if (!snapshot) {
      return false
    }

    await saveDailyCheckIn({
      date: today,
      status,
      dailyLimitSnapshot: snapshot.dailySafeLimit,
      deltaAmount,
    })
    setCheckInStatus(null)
    setCheckInDelta('0')
    setIsEditingCheckIn(false)
    setNotice(t('message.checkInSaved'))
    return true
  }

  function startEditingCheckIn() {
    if (!todayCheckIn) {
      return
    }

    setCheckInStatus(todayCheckIn.status === 'within_limit' ? null : todayCheckIn.status)
    setCheckInDelta(String(todayCheckIn.deltaAmount ?? 0))
    setIsEditingCheckIn(true)
  }

  function cancelEditingCheckIn() {
    setCheckInStatus(null)
    setCheckInDelta('0')
    setIsEditingCheckIn(false)
  }

  async function handleDeltaCheckInSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!checkInStatus) {
      return false
    }

    return saveCheckIn(checkInStatus, readNumber(checkInDelta))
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
      status,
    })
    setNotice(t('message.checkpointMarked', { status: t(`enum.status.${status}`) }))
  }

  async function handlePayRecurringCheckpoint(checkpoint: FinancialCheckpoint) {
    if (checkpoint.recurrence !== 'monthly' || checkpoint.effect !== 'outflow') {
      return
    }

    const occurrenceDate = getNextUnresolvedMonthlyOccurrenceDate(
      checkpoint,
      occurrenceResolutions,
      today,
    )

    if (!occurrenceDate) {
      return
    }

    await resolveCheckpointOccurrence({
      checkpointId: checkpoint.id,
      occurrenceDate,
      status: 'completed',
    })
    setNotice(t('message.checkpointPaidNow', {
      date: occurrenceDate,
      title: checkpoint.title,
    }))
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
      status: 'planned',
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

  async function handlePurchaseSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = readNumber(purchaseAmount)

    if (amount <= 0) {
      setNotice(t('message.purchaseAmountRequired'))
      return
    }

    await simulatePurchase({ amount })
  }

  function resetPurchaseForm() {
    setPurchaseAmount('0')
    clearAffordabilityResult()
  }

  async function handleCashMovementSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const amount = readNumber(cashMovementAmount)

    if (!cashMovementDirection || amount <= 0) {
      setNotice(t('message.cashMovementAmountRequired'))
      return false
    }

    await addCashMovement({
      direction: cashMovementDirection,
      amount,
      note: cashMovementNote,
    })
    setNotice(t('message.cashMovementSaved'))
    return true
  }

  async function handleDetailedExpenseSubmit(amount: number, categoryId: string) {
    const category = categories.find((item) => item.id === categoryId)

    if (amount <= 0) {
      setNotice(t('message.expenseAmountRequired'))
      return false
    }

    if (!category) {
      setNotice(t('message.expenseCategoryRequired'))
      return false
    }

    await addOptionalExpense({
      amount,
      date: today,
      dateTime: new Date().toISOString(),
      categoryId: category.id,
      necessity: getExpenseNecessity(category.kind),
      dailyLimitSnapshot: detailedDaySummary.limitSnapshot,
    })
    setNotice(t('message.expenseSaved'))
    return true
  }

  async function handleSavePurchase() {
    if (!affordabilityResult) {
      return
    }

    const defaultCategory = categories.find((category) => category.id === 'other')
    const isDetailed = settings?.calculationMode === 'detailed'

    await addOptionalExpense({
      amount: affordabilityResult.amount,
      date: today,
      dateTime: `${affordabilityResult.date}T23:59:59.999Z`,
      categoryId: isDetailed ? defaultCategory?.id : undefined,
      necessity: isDetailed && defaultCategory
        ? getExpenseNecessity(defaultCategory.kind)
        : 'optional',
      dailyLimitSnapshot: isDetailed ? detailedDaySummary.limitSnapshot : undefined,
    })
    clearAffordabilityResult()
    setPurchaseAmount('0')
    setNotice(t('message.purchaseSaved'))
  }

  return {
    affordabilityResult,
    appStatus,
    boundaryCheckpoint,
    cashMovementForm: {
      amount: cashMovementAmount,
      cancel: () => {
        setCashMovementDirection(null)
        setCashMovementAmount('')
        setCashMovementNote('')
      },
      direction: cashMovementDirection,
      note: cashMovementNote,
      selectDirection: setCashMovementDirection,
      setAmount: setCashMovementAmount,
      setNote: setCashMovementNote,
      submit: handleCashMovementSubmit,
    },
    checkInForm: {
      cancelEditing: cancelEditingCheckIn,
      delta: checkInDelta,
      existing: todayCheckIn,
      isEditing: isEditingCheckIn,
      saveWithinLimit: () => saveCheckIn('within_limit'),
      setDelta: setCheckInDelta,
      setStatus: setCheckInStatus,
      startEditing: startEditingCheckIn,
      status: checkInStatus,
      submit: handleDeltaCheckInSubmit,
    },
    detailedExpenseForm: {
      categories: detailedCategories,
      expenseCount: detailedDaySummary.expenseCount,
      limitSnapshot: detailedDaySummary.limitSnapshot,
      save: handleDetailedExpenseSubmit,
      spentAmount: detailedDaySummary.spentAmount,
    },
    checkpointForm: {
      amount: checkpointAmount,
      date: checkpointDate,
      dayOfMonth: checkpointDayOfMonth,
      effect: checkpointEffect,
      recurrence: checkpointRecurrence,
      setAmount: setCheckpointAmount,
      setDate: setCheckpointDate,
      setDayOfMonth: setCheckpointDayOfMonth,
      setEffect: setCheckpointEffect,
      setRecurrence: setCheckpointRecurrence,
      setTitle: setCheckpointTitle,
      submit: handleCheckpointSubmit,
      title: checkpointTitle,
    },
    correctionForm: {
      amount: correctionAmount,
      setAmount: setCorrectionAmount,
      submit: handleCorrectionSubmit,
    },
    errorMessage,
    i18n: {
      intlLocale,
      localizeMessage,
      t,
      translateCategoryName,
    },
    isCheckingAffordability,
    isSaving,
    dismissNotice: () => setNotice(null),
    notice,
    planIssue,
    purchaseForm: {
      amount: purchaseAmount,
      reset: resetPurchaseForm,
      savePurchase: handleSavePurchase,
      setAmount: setPurchaseAmount,
      submit: handlePurchaseSubmit,
    },
    reschedule: {
      dates: rescheduleDates,
      resolveCheckpoint: handleResolveCheckpoint,
      rescheduleCheckpoint: handleRescheduleCheckpoint,
      setDate: setRescheduleDate,
    },
    settings,
    setupForm: {
      balance: setupBalance,
      incomeAmount: setupIncomeAmount,
      incomeDate: setupIncomeDate,
      paymentAmount: setupPaymentAmount,
      paymentDate: setupPaymentDate,
      paymentTitle: setupPaymentTitle,
      reserveAmount: setupReserveAmount,
      reserveDate: setupReserveDate,
      reserveTitle: setupReserveTitle,
      setBalance: setSetupBalance,
      setIncomeAmount: setSetupIncomeAmount,
      setIncomeDate: setSetupIncomeDate,
      setPaymentAmount: setSetupPaymentAmount,
      setPaymentDate: setSetupPaymentDate,
      setPaymentTitle: setSetupPaymentTitle,
      setReserveAmount: setSetupReserveAmount,
      setReserveDate: setSetupReserveDate,
      setReserveTitle: setSetupReserveTitle,
      submit: handleSetupSubmit,
    },
    snapshot,
    today,
    upcomingCheckpointActions: {
      getOccurrenceDate: (checkpoint: FinancialCheckpoint) =>
        getNextCheckpointOccurrenceDate(checkpoint, occurrenceResolutions, today),
      payNow: handlePayRecurringCheckpoint,
    },
    upcomingCheckpoints,
  }
}

export type TodayScreenController = ReturnType<typeof useTodayScreenController>
