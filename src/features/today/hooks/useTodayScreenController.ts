import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { Category } from '@/domain/types'
import type {
  TodayActivePanel,
  TodayAffordabilityFormViewModel,
  TodayExpenseFormViewModel,
  TodayQuickActionsViewModel,
  TodayScreenController,
} from '@/features/today/today-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

function getDefaultCategoryId(categories: Category[]) {
  return categories.find((category) => category.kind === 'essential')?.id ?? categories[0]?.id ?? 'other'
}

export function useTodayScreenController(): TodayScreenController {
  const { localizeMessage, t } = useI18n()
  const categories = useAppStore(appStoreSelectors.categories)
  const refresh = useAppStore(appStoreSelectors.refresh)
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const status = useAppStore(appStoreSelectors.status)
  const settings = useAppStore(appStoreSelectors.settings)
  const errorMessage = useAppStore(appStoreSelectors.errorMessage)
  const actionErrorMessage = useAppStore(appStoreSelectors.actionErrorMessage)
  const affordabilityResult = useAppStore(appStoreSelectors.affordabilityResult)
  const isSavingExpense = useAppStore(appStoreSelectors.isSavingExpense)
  const isCheckingAffordability = useAppStore(appStoreSelectors.isCheckingAffordability)
  const addExpense = useAppStore(appStoreSelectors.addExpense)
  const checkExpenseAffordability = useAppStore(appStoreSelectors.checkExpenseAffordability)
  const clearAffordabilityResult = useAppStore(appStoreSelectors.clearAffordabilityResult)

  const [activePanel, setActivePanel] = useState<TodayActivePanel>(null)
  const [expenseAmount, setExpenseAmount] = useState('')
  const [expenseCategoryId, setExpenseCategoryId] = useState('')
  const [expenseNote, setExpenseNote] = useState('')
  const [expenseFormError, setExpenseFormError] = useState<string | null>(null)
  const [affordabilityAmount, setAffordabilityAmount] = useState('')
  const [affordabilityCategoryId, setAffordabilityCategoryId] = useState('')
  const [affordabilityNote, setAffordabilityNote] = useState('')
  const [affordabilityFormError, setAffordabilityFormError] = useState<string | null>(null)

  const defaultCategoryId = useMemo(() => getDefaultCategoryId(categories), [categories])
  const resolvedExpenseCategoryId = expenseCategoryId || defaultCategoryId
  const resolvedAffordabilityCategoryId = affordabilityCategoryId || defaultCategoryId

  async function handleExpenseSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const amount = Number(expenseAmount)

    if (!Number.isFinite(amount) || amount <= 0) {
      setExpenseFormError(t('message.expenseAmountRequired'))
      return
    }

    if (!resolvedExpenseCategoryId) {
      setExpenseFormError(t('message.expenseCategoryRequired'))
      return
    }

    setExpenseFormError(null)

    try {
      await addExpense({
        amount,
        categoryId: resolvedExpenseCategoryId,
        note: expenseNote,
      })

      setExpenseAmount('')
      setExpenseNote('')
      setActivePanel(null)
    } catch {
      return
    }
  }

  async function handleAffordabilitySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const amount = Number(affordabilityAmount)

    if (!Number.isFinite(amount) || amount <= 0) {
      setAffordabilityFormError(t('message.affordabilityAmountRequired'))
      return
    }

    setAffordabilityFormError(null)

    try {
      await checkExpenseAffordability({
        amount,
        categoryId: resolvedAffordabilityCategoryId || undefined,
        note: affordabilityNote,
      })
    } catch {
      return
    }
  }

  function openExpensePanel() {
    clearAffordabilityResult()
    setExpenseFormError(null)
    setActivePanel((current) => (current === 'expense' ? null : 'expense'))
  }

  function openAffordabilityPanel() {
    setAffordabilityFormError(null)
    setActivePanel((current) => (current === 'affordability' ? null : 'affordability'))
  }

  const expenseForm: TodayExpenseFormViewModel = {
    categories,
    errorMessage: expenseFormError,
    isSaving: isSavingExpense,
    note: expenseNote,
    onAmountChange: setExpenseAmount,
    onCategoryChange: setExpenseCategoryId,
    onNoteChange: setExpenseNote,
    onSubmit: handleExpenseSubmit,
    resolvedCategoryId: resolvedExpenseCategoryId,
    value: expenseAmount,
  }

  const affordabilityForm: TodayAffordabilityFormViewModel = {
    categories,
    errorMessage: affordabilityFormError,
    isChecking: isCheckingAffordability,
    note: affordabilityNote,
    onAmountChange: setAffordabilityAmount,
    onCategoryChange: setAffordabilityCategoryId,
    onNoteChange: setAffordabilityNote,
    onSubmit: handleAffordabilitySubmit,
    resolvedCategoryId: resolvedAffordabilityCategoryId,
    value: affordabilityAmount,
  }

  const quickActions: TodayQuickActionsViewModel = {
    actionErrorMessage: actionErrorMessage ? localizeMessage(actionErrorMessage) : null,
    activePanel,
    affordabilityForm,
    expenseForm,
    onOpenAffordabilityPanel: openAffordabilityPanel,
    onOpenExpensePanel: openExpensePanel,
  }

  return {
    affordabilityResult,
    errorMessage: errorMessage ? localizeMessage(errorMessage) : null,
    quickActions,
    refresh,
    settings,
    snapshot,
    status,
  }
}
