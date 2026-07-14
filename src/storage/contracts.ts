import type {
  AffordabilityCheck,
  BalanceCorrection,
  CashMovement,
  Category,
  CheckpointOccurrenceResolution,
  DailyCheckIn,
  FinancialCheckpoint,
  GuidanceProgress,
  HistoryUndoEntry,
  OptionalExpense,
  Settings,
} from '@/domain/types'

export interface Repository<T, TKey extends string> {
  clear: () => Promise<void>
  count: () => Promise<number>
  delete: (id: TKey) => Promise<void>
  get: (id: TKey) => Promise<T | undefined>
  list: () => Promise<T[]>
  put: (value: T) => Promise<TKey>
  bulkPut: (values: T[]) => Promise<void>
}

export interface RepositoryBundle {
  financialCheckpoints: Repository<FinancialCheckpoint, FinancialCheckpoint['id']>
  guidanceProgress: Repository<GuidanceProgress, GuidanceProgress['id']>
  historyUndoEntries: Repository<HistoryUndoEntry, HistoryUndoEntry['id']>
  checkpointOccurrenceResolutions: Repository<CheckpointOccurrenceResolution, CheckpointOccurrenceResolution['id']>
  dailyCheckIns: Repository<DailyCheckIn, DailyCheckIn['id']>
  balanceCorrections: Repository<BalanceCorrection, BalanceCorrection['id']>
  cashMovements: Repository<CashMovement, CashMovement['id']>
  optionalExpenses: Repository<OptionalExpense, OptionalExpense['id']>
  affordabilityChecks: Repository<AffordabilityCheck, AffordabilityCheck['id']>
  categories: Repository<Category, Category['id']>
  settings: Repository<Settings, Settings['id']>
}

export interface AppDataSnapshot {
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
  settings: Settings
}
