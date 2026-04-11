import type {
  AffordabilityCheckResult,
  CalculationSnapshot,
} from '@/domain/engine/calculation-engine'
import type {
  Category,
  Expense,
  IncomeEvent,
  Obligation,
  Settings,
} from '@/domain/types'
import type {
  CreateCategoryInput,
  CreateExpenseInput,
  CreateIncomeInput,
  CreateObligationInput,
  UpdateCategoryInput,
  UpdateExpenseInput,
  UpdateIncomeInput,
  UpdateObligationInput,
  UpdateSettingsInput,
} from '@/storage/app-data-service'

export type AppStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface CheckExpenseAffordabilityInput {
  amount: number
  categoryId?: string
  note?: string
}

export interface AppStoreDataState {
  categories: Category[]
  expenses: Expense[]
  incomes: IncomeEvent[]
  obligations: Obligation[]
  settings: Settings | null
  snapshot: CalculationSnapshot | null
}

export interface AppStoreMetaState {
  status: AppStatus
  errorMessage: string | null
  actionErrorMessage: string | null
  affordabilityResult: AffordabilityCheckResult | null
  isSavingExpense: boolean
  isCheckingAffordability: boolean
}

export interface AppStoreActions {
  initialize: () => Promise<void>
  refresh: () => Promise<void>
  addExpense: (input: CreateExpenseInput) => Promise<void>
  addCategory: (input: CreateCategoryInput) => Promise<void>
  updateCategory: (input: UpdateCategoryInput) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
  updateExpense: (input: UpdateExpenseInput) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
  addIncome: (input: CreateIncomeInput) => Promise<void>
  updateIncome: (input: UpdateIncomeInput) => Promise<void>
  deleteIncome: (id: string) => Promise<void>
  addObligation: (input: CreateObligationInput) => Promise<void>
  updateObligation: (input: UpdateObligationInput) => Promise<void>
  deleteObligation: (id: string) => Promise<void>
  updateSettings: (input: UpdateSettingsInput) => Promise<void>
  exportBackupJson: () => Promise<string>
  importBackupJson: (json: string) => Promise<void>
  checkExpenseAffordability: (input: CheckExpenseAffordabilityInput) => Promise<void>
  clearAffordabilityResult: () => void
}

export type AppStoreState = AppStoreDataState & AppStoreMetaState
export type AppStore = AppStoreState & AppStoreActions
