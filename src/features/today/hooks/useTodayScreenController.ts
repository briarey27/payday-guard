import { type FormEvent, useEffect, useMemo, useState } from 'react'

import { accessStoreSelectors, useAccessStore } from '@/app/access/access-store'
import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import {
  classifyDailyCheckInSpend,
  getDailyCheckInSpendAmount,
} from '@/domain/daily-check-ins'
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
import { addDays, compareDateKeys, todayKey } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import {
  SETUP_COMPLETED_MILESTONE_ID,
  SETUP_COMPLETED_MILESTONE_VERSION,
} from '@/shared/guidance'
import type { TransientNoticeState } from '@/shared/ui/TransientNotice'
import {
  getCheckpointKind,
  getNextCheckpointOccurrenceDate,
  getNextRecurringIncomeDate,
  getPlanIssueSummary,
  getUpcomingPlannedCheckpoints,
  readNumber,
} from '@/features/today/lib/today-screen-model'

type TodayValidationField =
  | 'cashMovementAmount'
  | 'cashMovementRepaymentDate'
  | 'checkInAmount'
  | 'checkpointAmount'
  | 'checkpointDate'
  | 'checkpointDayOfMonth'
  | 'checkpointTitle'
  | 'categoryName'
  | 'expenseAmount'
  | 'expenseCategory'
  | 'purchaseAmount'
  | 'setupBalance'

export function useTodayScreenController() {
  const appStatus = useAppStore(appStoreSelectors.status)
  const errorMessage = useAppStore(appStoreSelectors.errorMessage)
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const settings = useAppStore(appStoreSelectors.settings)
  const capabilities = useAccessStore(accessStoreSelectors.capabilities)
  const calculationMode = capabilities.canUseDetailedTracking
    ? settings?.calculationMode ?? 'simple'
    : 'simple'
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
  const addCategory = useAppStore(appStoreSelectors.addCategory)
  const refresh = useAppStore(appStoreSelectors.refresh)
  const addCashMovement = useAppStore(appStoreSelectors.addCashMovement)
  const addCheckpoint = useAppStore(appStoreSelectors.addCheckpoint)
  const updateCheckpoint = useAppStore(appStoreSelectors.updateCheckpoint)
  const resolveCheckpointOccurrence = useAppStore(appStoreSelectors.resolveCheckpointOccurrence)
  const saveDailyCheckIn = useAppStore(appStoreSelectors.saveDailyCheckIn)
  const addOptionalExpense = useAppStore(appStoreSelectors.addOptionalExpense)
  const deleteCategory = useAppStore(appStoreSelectors.deleteCategory)
  const simulatePurchase = useAppStore(appStoreSelectors.simulatePurchase)
  const clearAffordabilityResult = useAppStore(appStoreSelectors.clearAffordabilityResult)
  const recordGuidanceProgress = useAppStore(appStoreSelectors.recordGuidanceProgress)
  const { intlLocale, localizeMessage, t, translateCategoryName } = useI18n()

  const [setupBalance, setSetupBalance] = useState('')
  const [correctionAmount, setCorrectionAmount] = useState('')
  const [checkpointTitle, setCheckpointTitle] = useState(() => t('default.rent'))
  const [checkpointAmount, setCheckpointAmount] = useState('0')
  const [checkpointDate, setCheckpointDate] = useState(addDays(todayKey(), 7))
  const [checkpointDayOfMonth, setCheckpointDayOfMonth] = useState('1')
  const [checkpointEffect, setCheckpointEffect] = useState<CheckpointEffect>('outflow')
  const [checkpointRecurrence, setCheckpointRecurrence] = useState<Recurrence>('none')
  const [checkInAmount, setCheckInAmount] = useState('0')
  const [isEditingCheckIn, setIsEditingCheckIn] = useState(false)
  const [purchaseAmount, setPurchaseAmount] = useState('0')
  const [cashMovementDirection, setCashMovementDirection] = useState<CashMovementDirection | null>(null)
  const [cashMovementAmount, setCashMovementAmount] = useState('')
  const [cashMovementNote, setCashMovementNote] = useState('')
  const [cashMovementIsBorrowed, setCashMovementIsBorrowed] = useState(false)
  const [cashMovementRepaymentDate, setCashMovementRepaymentDate] = useState('')
  const [cashMovementUseFinancialProtection, setCashMovementUseFinancialProtection] = useState(false)
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<TransientNoticeState | null>(null)
  const [validationErrors, setValidationErrors] = useState<Partial<Record<TodayValidationField, boolean>>>({})

  const today = todayKey()
  const financialProtectionAvailable = Math.max(0, snapshot?.minProjectedSurplus ?? 0)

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
    const systemCategories = SYSTEM_CATEGORIES.flatMap((category) => {
      const storedCategory = categoryById.get(category.id)
      return storedCategory ? [storedCategory] : []
    })
    const customCategories = categories
      .filter((category) => !category.isSystem)
      .toSorted((left, right) => left.name.localeCompare(right.name, intlLocale))

    return [
      ...systemCategories.filter((category) => category.id !== 'other'),
      ...customCategories,
      ...systemCategories.filter((category) => category.id === 'other'),
    ]
  }, [categories, intlLocale])
  const upcomingCheckpoints = useMemo(
    () => getUpcomingPlannedCheckpoints(checkpoints, occurrenceResolutions, today),
    [checkpoints, occurrenceResolutions, today],
  )
  const nextRecurringIncomeDate = useMemo(
    () => getNextRecurringIncomeDate(checkpoints, occurrenceResolutions, today),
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

  function showStatus(message: string) {
    setNotice({ message, role: 'status' })
  }

  function showValidationError(message: string, fields: TodayValidationField[]) {
    setValidationErrors((current) => ({
      ...current,
      ...Object.fromEntries(fields.map((field) => [field, true])),
    }))
    setNotice({ message, role: 'alert' })
  }

  function clearValidationError(field: TodayValidationField) {
    setValidationErrors((current) => {
      if (!current[field]) {
        return current
      }

      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function handleSetupSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(null)
    setValidationErrors({})

    const balanceAmount = Number(setupBalance)
    const balanceInvalid = !setupBalance.trim() || !Number.isFinite(balanceAmount)

    if (balanceInvalid) {
      showValidationError(t('message.balanceAmountRequired'), ['setupBalance'])
      return
    }

    await addBalanceCorrection({
      amount: balanceAmount,
      reason: 'initial_setup',
    })

    await recordGuidanceProgress({
      campaignId: SETUP_COMPLETED_MILESTONE_ID,
      version: SETUP_COMPLETED_MILESTONE_VERSION,
      status: 'completed',
    })
    setValidationErrors({})
    setNotice(null)
  }

  async function handleCorrectionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await addBalanceCorrection({
      amount: readNumber(correctionAmount),
      reason: 'manual_correction',
    })
    setCorrectionAmount('')
    showStatus(t('message.balanceUpdated'))
  }

  async function handleCheckpointSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = readNumber(checkpointAmount)
    const dayOfMonth = Math.trunc(readNumber(checkpointDayOfMonth))
    const recurrence = checkpointEffect === 'target_reserve' ? 'none' : checkpointRecurrence
    const titleInvalid = !checkpointTitle.trim()
    const amountInvalid = amount <= 0

    if (titleInvalid || amountInvalid) {
      showValidationError(
        t('message.addTitleAmount'),
        [
          ...(titleInvalid ? ['checkpointTitle' as const] : []),
          ...(amountInvalid ? ['checkpointAmount' as const] : []),
        ],
      )
      return
    }

    if (recurrence === 'none' && !checkpointDate) {
      showValidationError(t('message.chooseCheckpointDate'), ['checkpointDate'])
      return
    }

    if (recurrence === 'monthly' && (dayOfMonth < 1 || dayOfMonth > 31)) {
      showValidationError(t('message.monthlyDayInvalid'), ['checkpointDayOfMonth'])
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
    setValidationErrors({})
    showStatus(t('message.checkpointSaved'))
  }

  async function handleCheckInSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!snapshot) {
      return false
    }

    const normalizedAmount = checkInAmount.replaceAll(',', '.')
    const spendAmount = Number(normalizedAmount)

    if (!checkInAmount.trim() || !Number.isFinite(spendAmount) || spendAmount < 0) {
      showValidationError(t('message.checkInAmountRequired'), ['checkInAmount'])
      return false
    }

    const dailyLimitSnapshot = todayCheckIn?.dailyLimitSnapshot ?? snapshot.dailySafeLimit
    const classification = classifyDailyCheckInSpend(dailyLimitSnapshot, spendAmount)

    await saveDailyCheckIn({
      date: today,
      status: classification.status,
      dailyLimitSnapshot,
      ...(classification.deltaAmount === undefined
        ? {}
        : { deltaAmount: classification.deltaAmount }),
    })
    setCheckInAmount('0')
    setIsEditingCheckIn(false)
    clearValidationError('checkInAmount')
    showStatus(t('message.checkInSaved'))
    return true
  }

  function startCheckIn() {
    const dailyLimitSnapshot = todayCheckIn?.dailyLimitSnapshot ?? snapshot?.dailySafeLimit ?? 0
    const spendAmount = todayCheckIn
      ? getDailyCheckInSpendAmount(todayCheckIn)
      : dailyLimitSnapshot

    setCheckInAmount(String(spendAmount))
    setIsEditingCheckIn(Boolean(todayCheckIn))
    clearValidationError('checkInAmount')
  }

  function cancelCheckIn() {
    setCheckInAmount('0')
    setIsEditingCheckIn(false)
    clearValidationError('checkInAmount')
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
    showStatus(t('message.checkpointMarked', { status: t(`enum.status.${status}`) }))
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
    showStatus(t('message.checkpointPaidNow', {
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
    showStatus(t('message.checkpointRescheduled'))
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
      showValidationError(t('message.purchaseAmountRequired'), ['purchaseAmount'])
      return
    }

    clearValidationError('purchaseAmount')
    await simulatePurchase({ amount })
  }

  function resetPurchaseForm() {
    setPurchaseAmount('0')
    clearValidationError('purchaseAmount')
    clearAffordabilityResult()
  }

  async function handleCashMovementSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const amount = readNumber(cashMovementAmount)
    const isBorrowing = cashMovementDirection === 'inflow' && cashMovementIsBorrowed
    const usesFinancialProtection =
      cashMovementDirection === 'outflow' && cashMovementUseFinancialProtection

    if (!cashMovementDirection || amount <= 0) {
      showValidationError(t('message.cashMovementAmountRequired'), ['cashMovementAmount'])
      return false
    }

    if (
      isBorrowing &&
      (
        !cashMovementRepaymentDate ||
        compareDateKeys(cashMovementRepaymentDate, today) < 0
      )
    ) {
      showValidationError(
        t('message.borrowingRepaymentDateRequired'),
        ['cashMovementRepaymentDate'],
      )
      return false
    }

    if (usesFinancialProtection && amount > financialProtectionAvailable) {
      showValidationError(
        t('message.financialProtectionInsufficient', {
          amount: formatAmount(financialProtectionAvailable, intlLocale),
        }),
        ['cashMovementAmount'],
      )
      return false
    }

    await addCashMovement({
      direction: cashMovementDirection,
      amount,
      note: cashMovementNote,
      ...(usesFinancialProtection
        ? { fundingSource: 'financial_protection' as const }
        : {}),
      ...(isBorrowing
        ? {
            borrowing: {
              repaymentDate: cashMovementRepaymentDate,
              repaymentTitle: t('today.cashMovement.borrowing.repaymentTitle'),
            },
          }
        : {}),
    })
    clearValidationError('cashMovementAmount')
    clearValidationError('cashMovementRepaymentDate')
    showStatus(t(
      isBorrowing
        ? 'message.borrowingSaved'
        : usesFinancialProtection
          ? 'message.financialProtectionExpenseSaved'
          : 'message.cashMovementSaved',
    ))
    return true
  }

  async function handleDetailedExpenseSubmit(amount: number, categoryId: string) {
    const category = categories.find((item) => item.id === categoryId)

    if (amount <= 0) {
      showValidationError(t('message.expenseAmountRequired'), ['expenseAmount'])
      return false
    }

    if (!category) {
      showValidationError(t('message.expenseCategoryRequired'), ['expenseCategory'])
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
    clearValidationError('expenseAmount')
    clearValidationError('expenseCategory')
    showStatus(t('message.expenseSaved'))
    return true
  }

  async function handleAddDetailedCategory(name: string) {
    const normalizedName = name.trim()

    if (!normalizedName) {
      showValidationError(t('message.categoryNameRequired'), ['categoryName'])
      return null
    }

    const categoryIdentity = normalizedName.toLocaleLowerCase(intlLocale)
    const isDuplicate = detailedCategories.some((category) => (
      translateCategoryName(category).trim().toLocaleLowerCase(intlLocale) === categoryIdentity
    ))

    if (isDuplicate) {
      showValidationError(t('message.categoryDuplicate'), ['categoryName'])
      return null
    }

    const category = await addCategory({
      name: normalizedName,
      kind: 'other',
    })
    clearValidationError('categoryName')
    showStatus(t('message.categorySaved'))
    return category
  }

  async function handleDeleteDetailedCategory(categoryId: string) {
    const category = categories.find((item) => item.id === categoryId)

    if (!category || category.isSystem) {
      showValidationError(t('message.categorySystemDelete'), [])
      return false
    }

    await deleteCategory(category.id)
    showStatus(t('message.categoryDeleted'))
    return true
  }

  async function handleSavePurchase() {
    if (!affordabilityResult) {
      return
    }

    const defaultCategory = categories.find((category) => category.id === 'other')
    const isDetailed = calculationMode === 'detailed'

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
    showStatus(t('message.purchaseSaved'))
  }

  return {
    affordabilityResult,
    appStatus,
    boundaryCheckpoint,
    calculationMode,
    cashMovementForm: {
      amount: cashMovementAmount,
      amountInvalid: validationErrors.cashMovementAmount ?? false,
      cancel: () => {
        setCashMovementDirection(null)
        setCashMovementAmount('')
        setCashMovementNote('')
        setCashMovementIsBorrowed(false)
        setCashMovementRepaymentDate('')
        setCashMovementUseFinancialProtection(false)
        clearValidationError('cashMovementAmount')
        clearValidationError('cashMovementRepaymentDate')
      },
      direction: cashMovementDirection,
      financialProtectionAvailable,
      isBorrowing: cashMovementIsBorrowed,
      note: cashMovementNote,
      repaymentDate: cashMovementRepaymentDate,
      repaymentDateInvalid: validationErrors.cashMovementRepaymentDate ?? false,
      selectDirection: (direction: CashMovementDirection) => {
        setCashMovementDirection(direction)
        if (direction === 'outflow') {
          setCashMovementIsBorrowed(false)
          setCashMovementRepaymentDate('')
          clearValidationError('cashMovementRepaymentDate')
        } else {
          setCashMovementUseFinancialProtection(false)
        }
        clearValidationError('cashMovementAmount')
      },
      setBorrowing: (isBorrowing: boolean) => {
        setCashMovementIsBorrowed(isBorrowing)
        if (isBorrowing && !cashMovementRepaymentDate) {
          setCashMovementRepaymentDate(nextRecurringIncomeDate ?? '')
        }
        clearValidationError('cashMovementRepaymentDate')
      },
      setAmount: (value: string) => {
        setCashMovementAmount(value)
        clearValidationError('cashMovementAmount')
      },
      setNote: setCashMovementNote,
      setUseFinancialProtection: setCashMovementUseFinancialProtection,
      setRepaymentDate: (value: string) => {
        setCashMovementRepaymentDate(value)
        clearValidationError('cashMovementRepaymentDate')
      },
      submit: handleCashMovementSubmit,
      today,
      usesFinancialProtection: cashMovementUseFinancialProtection,
    },
    checkInForm: {
      amount: checkInAmount,
      amountInvalid: validationErrors.checkInAmount ?? false,
      cancel: cancelCheckIn,
      dailyLimit: todayCheckIn?.dailyLimitSnapshot ?? snapshot?.dailySafeLimit ?? 0,
      existing: todayCheckIn,
      isEditing: isEditingCheckIn,
      setAmount: (value: string) => {
        setCheckInAmount(value.replaceAll(',', '.'))
        clearValidationError('checkInAmount')
      },
      start: startCheckIn,
      submit: handleCheckInSubmit,
    },
    detailedExpenseForm: {
      addCategory: handleAddDetailedCategory,
      amountInvalid: validationErrors.expenseAmount ?? false,
      categories: detailedCategories,
      categoryInvalid: validationErrors.expenseCategory ?? false,
      categoryNameInvalid: validationErrors.categoryName ?? false,
      clearAmountError: () => clearValidationError('expenseAmount'),
      clearCategoryError: () => clearValidationError('expenseCategory'),
      clearCategoryNameError: () => clearValidationError('categoryName'),
      deleteCategory: handleDeleteDetailedCategory,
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
      errors: {
        amount: validationErrors.checkpointAmount ?? false,
        date: validationErrors.checkpointDate ?? false,
        dayOfMonth: validationErrors.checkpointDayOfMonth ?? false,
        title: validationErrors.checkpointTitle ?? false,
      },
      recurrence: checkpointRecurrence,
      setAmount: (value: string) => {
        setCheckpointAmount(value)
        clearValidationError('checkpointAmount')
      },
      setDate: (value: string) => {
        setCheckpointDate(value)
        clearValidationError('checkpointDate')
      },
      setDayOfMonth: (value: string) => {
        setCheckpointDayOfMonth(value)
        clearValidationError('checkpointDayOfMonth')
      },
      setEffect: setCheckpointEffect,
      setRecurrence: setCheckpointRecurrence,
      setTitle: (value: string) => {
        setCheckpointTitle(value)
        clearValidationError('checkpointTitle')
      },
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
      amountInvalid: validationErrors.purchaseAmount ?? false,
      reset: resetPurchaseForm,
      savePurchase: handleSavePurchase,
      setAmount: (value: string) => {
        setPurchaseAmount(value)
        clearValidationError('purchaseAmount')
      },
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
      errors: {
        balance: validationErrors.setupBalance ?? false,
      },
      setBalance: (value: string) => {
        setSetupBalance(value)
        clearValidationError('setupBalance')
      },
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
