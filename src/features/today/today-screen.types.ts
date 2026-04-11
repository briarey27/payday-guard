import type { AppStatus } from '@/app/state/app-store.types'
import type { FormEvent } from 'react'

import type { AffordabilityCheckResult, CalculationSnapshot } from '@/domain/engine/calculation-engine'
import type { Category, Settings } from '@/domain/types'

export type TodayActivePanel = 'expense' | 'affordability' | null

export interface TodayExpenseFormViewModel {
  categories: Category[]
  errorMessage: string | null
  isSaving: boolean
  note: string
  onAmountChange: (value: string) => void
  onCategoryChange: (value: string) => void
  onNoteChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  resolvedCategoryId: string
  value: string
}

export interface TodayAffordabilityFormViewModel {
  categories: Category[]
  errorMessage: string | null
  isChecking: boolean
  note: string
  onAmountChange: (value: string) => void
  onCategoryChange: (value: string) => void
  onNoteChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  resolvedCategoryId: string
  value: string
}

export interface TodayQuickActionsViewModel {
  actionErrorMessage: string | null
  activePanel: TodayActivePanel
  affordabilityForm: TodayAffordabilityFormViewModel
  expenseForm: TodayExpenseFormViewModel
  onOpenAffordabilityPanel: () => void
  onOpenExpensePanel: () => void
}

export interface TodayScreenController {
  affordabilityResult: AffordabilityCheckResult | null
  errorMessage: string | null
  quickActions: TodayQuickActionsViewModel
  refresh: () => Promise<void>
  settings: Settings | null
  snapshot: CalculationSnapshot | null
  status: AppStatus
}
