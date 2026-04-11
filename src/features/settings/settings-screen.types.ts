import type { Dispatch, FormEvent, SetStateAction } from 'react'

import type { Category, Expense, IncomeEvent, Obligation, Settings } from '@/domain/types'

export interface SettingsScreenController {
  actionErrorMessage: string | null
  categories: Category[]
  categoryLookup: Map<string, string>
  defaultDate: string
  editingCategoryId: string | null
  editingExpenseId: string | null
  editingIncomeId: string | null
  editingObligationId: string | null
  expenses: Expense[]
  exportedJson: string
  handleBackupExport: () => Promise<void>
  handleBackupImport: (event: FormEvent<HTMLFormElement>) => Promise<void>
  handleCategoryCreate: (event: FormEvent<HTMLFormElement>) => Promise<void>
  handleCategoryDelete: (id: string) => Promise<void>
  handleCategoryUpdate: (event: FormEvent<HTMLFormElement>, id: string) => Promise<void>
  handleExpenseDelete: (id: string) => Promise<void>
  handleExpenseUpdate: (event: FormEvent<HTMLFormElement>, id: string) => Promise<void>
  handleIncomeCreate: (event: FormEvent<HTMLFormElement>) => Promise<void>
  handleIncomeDelete: (id: string) => Promise<void>
  handleIncomeUpdate: (event: FormEvent<HTMLFormElement>, id: string) => Promise<void>
  handleObligationCreate: (event: FormEvent<HTMLFormElement>) => Promise<void>
  handleObligationDelete: (id: string) => Promise<void>
  handleObligationUpdate: (event: FormEvent<HTMLFormElement>, id: string) => Promise<void>
  handleSettingsSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  incomes: IncomeEvent[]
  importJson: string
  notice: string | null
  obligations: Obligation[]
  pendingAction: string | null
  recentExpenses: Expense[]
  recentIncomes: IncomeEvent[]
  setEditingCategoryId: Dispatch<SetStateAction<string | null>>
  setEditingExpenseId: Dispatch<SetStateAction<string | null>>
  setEditingIncomeId: Dispatch<SetStateAction<string | null>>
  setEditingObligationId: Dispatch<SetStateAction<string | null>>
  setImportJson: Dispatch<SetStateAction<string>>
  settings: Settings | null
  settingsFormKey: string
  sortedCategories: Category[]
  upcomingObligations: Obligation[]
}

export interface SettingsOverviewCardProps {
  actionErrorMessage: string | null
  expensesCount: number
  incomesCount: number
  notice: string | null
  obligationsCount: number
  settings: Settings
}

export interface RuleSettingsCardProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  pendingAction: string | null
  settings: Settings
  settingsFormKey: string
}

export interface IncomeCreateCardProps {
  defaultDate: string
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  pendingAction: string | null
}

export interface ObligationCreateCardProps {
  defaultDate: string
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  pendingAction: string | null
}

export interface CategoryCreateCardProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  pendingAction: string | null
}

export interface BackupCardProps {
  exportedJson: string
  importJson: string
  onExport: () => Promise<void>
  onImportJsonChange: (value: string) => void
  onImportSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  pendingAction: string | null
}

export interface CategoryManagerCardProps {
  categories: Category[]
  editingCategoryId: string | null
  onCancelEdit: () => void
  onDelete: (id: string) => Promise<void>
  onStartEdit: (id: string) => void
  onUpdateSubmit: (event: FormEvent<HTMLFormElement>, id: string) => Promise<void>
  pendingAction: string | null
}

export interface IncomeManagerCardProps {
  currency: string
  editingIncomeId: string | null
  incomes: IncomeEvent[]
  onCancelEdit: () => void
  onDelete: (id: string) => Promise<void>
  onStartEdit: (id: string) => void
  onUpdateSubmit: (event: FormEvent<HTMLFormElement>, id: string) => Promise<void>
  pendingAction: string | null
}

export interface ObligationManagerCardProps {
  currency: string
  editingObligationId: string | null
  obligations: Obligation[]
  onCancelEdit: () => void
  onDelete: (id: string) => Promise<void>
  onStartEdit: (id: string) => void
  onUpdateSubmit: (event: FormEvent<HTMLFormElement>, id: string) => Promise<void>
  pendingAction: string | null
}

export interface ExpenseManagerCardProps {
  categories: Category[]
  categoryLookup: Map<string, string>
  currency: string
  editingExpenseId: string | null
  expenses: Expense[]
  onCancelEdit: () => void
  onDelete: (id: string) => Promise<void>
  onStartEdit: (id: string) => void
  onUpdateSubmit: (event: FormEvent<HTMLFormElement>, id: string) => Promise<void>
  pendingAction: string | null
}
