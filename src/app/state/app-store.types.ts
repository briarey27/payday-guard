import type {
  AffordabilityResult,
  CalculationSnapshot,
} from '@/domain/engine/calculation-engine'
import type {
  AffordabilityCheck,
  BalanceCorrection,
  CashMovement,
  Category,
  CheckpointOccurrenceResolution,
  DailyCheckIn,
  FinancialCheckpoint,
  GuidanceProgress,
  GuidanceProgressStatus,
  HistoryUndoEntry,
  OptionalExpense,
  Settings,
} from '@/domain/types'
import type {
  CreateBalanceCorrectionInput,
  CreateCashMovementInput,
  CreateCategoryInput,
  CreateCheckpointInput,
  CreateOptionalExpenseInput,
  PurchaseSimulationInput,
  ResolveCheckpointOccurrenceInput,
  ResolveGoalContributionInput,
  SaveDailyCheckInInput,
  UpdateCategoryInput,
  UpdateCheckpointInput,
  UpdateSettingsInput,
} from '@/storage/app-data-service'

export type AppStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface AppStoreDataState {
  financialCheckpoints: FinancialCheckpoint[]
  guidanceProgress: GuidanceProgress[]
  historyUndoEntries: HistoryUndoEntry[]
  checkpointOccurrenceResolutions: CheckpointOccurrenceResolution[]
  dailyCheckIns: DailyCheckIn[]
  balanceCorrections: BalanceCorrection[]
  cashMovements: CashMovement[]
  optionalExpenses: OptionalExpense[]
  affordabilityChecks: AffordabilityCheck[]
  categories: Category[]
  settings: Settings | null
  snapshot: CalculationSnapshot | null
}

export interface AppStoreMetaState {
  status: AppStatus
  errorMessage: string | null
  actionErrorMessage: string | null
  affordabilityResult: AffordabilityResult | null
  isSaving: boolean
  isCheckingAffordability: boolean
}

export interface AppStoreActions {
  initialize: () => Promise<void>
  refresh: () => Promise<void>
  addCheckpoint: (input: CreateCheckpointInput) => Promise<void>
  updateCheckpoint: (input: UpdateCheckpointInput) => Promise<void>
  resolveCheckpointOccurrence: (input: ResolveCheckpointOccurrenceInput) => Promise<void>
  resolveGoalContribution: (input: ResolveGoalContributionInput) => Promise<void>
  deleteCheckpoint: (id: string) => Promise<void>
  addBalanceCorrection: (input: CreateBalanceCorrectionInput) => Promise<void>
  addCashMovement: (input: CreateCashMovementInput) => Promise<void>
  saveDailyCheckIn: (input: SaveDailyCheckInInput) => Promise<void>
  addOptionalExpense: (input: CreateOptionalExpenseInput) => Promise<void>
  addCategory: (input: CreateCategoryInput) => Promise<Category>
  updateCategory: (input: UpdateCategoryInput) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
  updateSettings: (input: UpdateSettingsInput) => Promise<void>
  recordGuidanceProgress: (input: {
    campaignId: string
    version: number
    status: GuidanceProgressStatus
  }) => Promise<void>
  undoLastHistoryAction: () => Promise<void>
  exportBackupJson: () => Promise<string>
  exportCsv: () => Promise<string>
  importBackupJson: (json: string) => Promise<void>
  resetAppData: () => Promise<void>
  simulatePurchase: (input: PurchaseSimulationInput) => Promise<void>
  clearAffordabilityResult: () => void
}

export type AppStoreState = AppStoreDataState & AppStoreMetaState
export type AppStore = AppStoreState & AppStoreActions
