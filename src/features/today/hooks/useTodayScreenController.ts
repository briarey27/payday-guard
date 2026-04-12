import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { buildTodayOverviewData } from '@/features/today/lib/today-overview'
import type {
  TodayActivePanel,
  TodayAffordabilityFormViewModel,
  TodayExpenseFormViewModel,
  TodayIncomeFormViewModel,
  TodayQuickCategoryOption,
  TodayQuickActionsViewModel,
  TodayScreenController,
} from '@/features/today/today-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { todayKey } from '@/shared/lib/date'

const QUICK_CATEGORY_IDS = {
  food: ['food', 'groceries', 'takeout'],
  transport: ['transport'],
  fun: ['fun'],
  important: ['important', 'household'],
  other: ['other', 'impulse'],
} as const

function resolveQuickCategories(
  categories: ReturnType<typeof appStoreSelectors.categories>,
  t: ReturnType<typeof useI18n>['t'],
) {
  const options: TodayQuickCategoryOption[] = []

  for (const [icon, candidates] of Object.entries(QUICK_CATEGORY_IDS) as Array<
    [TodayQuickCategoryOption['icon'], readonly string[]]
  >) {
    const category = categories.find((item) => candidates.includes(item.id))

    if (!category) {
      continue
    }

    options.push({
      icon,
      id: category.id,
      label: t(`today.category.${icon}`),
    })
  }

  return options
}

function getFallbackCategoryId(categories: ReturnType<typeof appStoreSelectors.categories>) {
  return (
    categories.find((category) => category.id === 'other')?.id ??
    categories.find((category) => category.kind === 'other')?.id ??
    categories[0]?.id ??
    ''
  )
}

export function useTodayScreenController(): TodayScreenController {
  const { localizeMessage, t } = useI18n()
  const categories = useAppStore(appStoreSelectors.categories)
  const incomes = useAppStore(appStoreSelectors.incomes)
  const obligations = useAppStore(appStoreSelectors.obligations)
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
  const addIncome = useAppStore(appStoreSelectors.addIncome)
  const checkExpenseAffordability = useAppStore(appStoreSelectors.checkExpenseAffordability)
  const clearAffordabilityResult = useAppStore(appStoreSelectors.clearAffordabilityResult)

  const [activePanel, setActivePanel] = useState<TodayActivePanel>(null)
  const [isOverviewOpen, setIsOverviewOpen] = useState(false)
  const [expenseAmount, setExpenseAmount] = useState('0')
  const [expenseCategoryId, setExpenseCategoryId] = useState('')
  const [expenseFormError, setExpenseFormError] = useState<string | null>(null)
  const [incomeAmount, setIncomeAmount] = useState('0')
  const [incomeFormError, setIncomeFormError] = useState<string | null>(null)
  const [isSavingIncome, setIsSavingIncome] = useState(false)
  const [affordabilityAmount, setAffordabilityAmount] = useState('0')
  const [affordabilityFormError, setAffordabilityFormError] = useState<string | null>(null)

  const quickCategories = useMemo(() => resolveQuickCategories(categories, t), [categories, t])
  const fallbackCategoryId = useMemo(() => getFallbackCategoryId(categories), [categories])
  const resolvedExpenseCategoryId = expenseCategoryId || fallbackCategoryId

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
      })

      setExpenseAmount('0')
      setExpenseCategoryId('')
      setActivePanel(null)
    } catch {
      return
    }
  }

  async function handleIncomeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const amount = Number(incomeAmount)

    if (!Number.isFinite(amount) || amount <= 0) {
      setIncomeFormError(t('message.incomeQuickAmountRequired'))
      return
    }

    setIncomeFormError(null)
    setIsSavingIncome(true)

    try {
      await addIncome({
        title: t('default.oneTimeIncomeTitle'),
        amount,
        date: todayKey(),
        status: 'received',
        recurrence: 'none',
      })

      setIncomeAmount('0')
      setActivePanel(null)
    } catch {
      return
    } finally {
      setIsSavingIncome(false)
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
      })
    } catch {
      return
    }
  }

  function closePanel() {
    setActivePanel(null)
  }

  function openOverview() {
    setIsOverviewOpen(true)
  }

  function closeOverview() {
    setIsOverviewOpen(false)
  }

  function openExpensePanel() {
    clearAffordabilityResult()
    setExpenseAmount('0')
    setExpenseCategoryId('')
    setExpenseFormError(null)
    setActivePanel('expense')
  }

  function openIncomePanel() {
    clearAffordabilityResult()
    setIncomeAmount('0')
    setIncomeFormError(null)
    setActivePanel('income')
  }

  function openAffordabilityPanel() {
    setAffordabilityAmount('0')
    setAffordabilityFormError(null)
    setActivePanel('affordability')
  }

  const expenseForm: TodayExpenseFormViewModel = {
    categories: quickCategories,
    errorMessage: expenseFormError,
    isSaving: isSavingExpense,
    onAmountChange: setExpenseAmount,
    onCategoryChange: setExpenseCategoryId,
    onSubmit: handleExpenseSubmit,
    selectedCategoryId: expenseCategoryId,
    value: expenseAmount,
  }

  const incomeForm: TodayIncomeFormViewModel = {
    errorMessage: incomeFormError,
    isSaving: isSavingIncome,
    onAmountChange: setIncomeAmount,
    onSubmit: handleIncomeSubmit,
    value: incomeAmount,
  }

  const affordabilityForm: TodayAffordabilityFormViewModel = {
    errorMessage: affordabilityFormError,
    isChecking: isCheckingAffordability,
    onAmountChange: setAffordabilityAmount,
    onSubmit: handleAffordabilitySubmit,
    value: affordabilityAmount,
  }

  const quickActions: TodayQuickActionsViewModel = {
    actionErrorMessage: actionErrorMessage ? localizeMessage(actionErrorMessage) : null,
    activePanel,
    affordabilityResult,
    affordabilityForm,
    expenseForm,
    incomeForm,
    onClosePanel: closePanel,
    onOpenAffordabilityPanel: openAffordabilityPanel,
    onOpenExpensePanel: openExpensePanel,
    onOpenIncomePanel: openIncomePanel,
  }

  const today = todayKey()
  const overviewData =
    snapshot === null ? null : buildTodayOverviewData(today, incomes, obligations, snapshot)
  const recommendation =
    overviewData?.recommendationDebtTitle
      ? t('today.overview.recommendationDebt', { title: overviewData.recommendationDebtTitle })
      : null

  return {
    affordabilityResult,
    errorMessage: errorMessage ? localizeMessage(errorMessage) : null,
    overview: {
      isOpen: isOverviewOpen,
      onClose: closeOverview,
      onOpen: openOverview,
      recommendation,
      upcomingIncomes: overviewData?.upcomingIncomes ?? [],
      upcomingObligations: overviewData?.upcomingObligations ?? [],
    },
    quickActions,
    refresh,
    settings,
    snapshot,
    status,
  }
}
