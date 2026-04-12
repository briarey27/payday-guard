import type { AppStatus } from '@/app/state/app-store.types'
import type { FormEvent } from 'react'

import type { AffordabilityCheckResult, CalculationSnapshot } from '@/domain/engine/calculation-engine'
import type { Settings } from '@/domain/types'
import type { TodayUpcomingItem } from '@/features/today/lib/today-overview'

export type TodayActivePanel = 'expense' | 'income' | 'affordability' | null

export interface TodayQuickCategoryOption {
  icon: 'food' | 'transport' | 'fun' | 'important' | 'other'
  id: string
  label: string
}

export interface TodayExpenseFormViewModel {
  categories: TodayQuickCategoryOption[]
  errorMessage: string | null
  isSaving: boolean
  onAmountChange: (value: string) => void
  onCategoryChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  selectedCategoryId: string
  value: string
}

export interface TodayAffordabilityFormViewModel {
  errorMessage: string | null
  isChecking: boolean
  onAmountChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  value: string
}

export interface TodayIncomeFormViewModel {
  errorMessage: string | null
  isSaving: boolean
  onAmountChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  value: string
}

export interface TodayQuickActionsViewModel {
  actionErrorMessage: string | null
  activePanel: TodayActivePanel
  affordabilityResult: AffordabilityCheckResult | null
  affordabilityForm: TodayAffordabilityFormViewModel
  expenseForm: TodayExpenseFormViewModel
  incomeForm: TodayIncomeFormViewModel
  onClosePanel: () => void
  onOpenAffordabilityPanel: () => void
  onOpenExpensePanel: () => void
  onOpenIncomePanel: () => void
}

export interface TodayOverviewViewModel {
  isOpen: boolean
  onClose: () => void
  onOpen: () => void
  recommendation: string | null
  upcomingIncomes: TodayUpcomingItem[]
  upcomingObligations: TodayUpcomingItem[]
}

export interface TodayScreenController {
  affordabilityResult: AffordabilityCheckResult | null
  errorMessage: string | null
  overview: TodayOverviewViewModel
  quickActions: TodayQuickActionsViewModel
  refresh: () => Promise<void>
  settings: Settings | null
  snapshot: CalculationSnapshot | null
  status: AppStatus
}
