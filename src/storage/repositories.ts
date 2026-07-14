import type { Table } from 'dexie'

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
import type { Repository, RepositoryBundle } from '@/storage/contracts'
import { appDatabase } from '@/storage/app-database'

function createRepository<T, TKey extends string>(table: Table<T, TKey>): Repository<T, TKey> {
  return {
    clear: async () => table.clear(),
    count: async () => table.count(),
    delete: async (id) => {
      await table.delete(id)
    },
    get: async (id) => table.get(id),
    list: async () => table.toArray(),
    put: async (value) => table.put(value),
    bulkPut: async (values) => {
      if (values.length > 0) {
        await table.bulkPut(values)
      }
    },
  }
}

export const repositories: RepositoryBundle = {
  guidanceProgress: createRepository<GuidanceProgress, GuidanceProgress['id']>(
    appDatabase.guidanceProgress as unknown as Table<GuidanceProgress, GuidanceProgress['id']>,
  ),
  checkpointOccurrenceResolutions: createRepository<CheckpointOccurrenceResolution, CheckpointOccurrenceResolution['id']>(
    appDatabase.checkpointOccurrenceResolutions as unknown as Table<CheckpointOccurrenceResolution, CheckpointOccurrenceResolution['id']>,
  ),
  financialCheckpoints: createRepository<FinancialCheckpoint, FinancialCheckpoint['id']>(
    appDatabase.financialCheckpoints as unknown as Table<FinancialCheckpoint, FinancialCheckpoint['id']>,
  ),
  historyUndoEntries: createRepository<HistoryUndoEntry, HistoryUndoEntry['id']>(
    appDatabase.historyUndoEntries as unknown as Table<HistoryUndoEntry, HistoryUndoEntry['id']>,
  ),
  dailyCheckIns: createRepository<DailyCheckIn, DailyCheckIn['id']>(
    appDatabase.dailyCheckIns as unknown as Table<DailyCheckIn, DailyCheckIn['id']>,
  ),
  balanceCorrections: createRepository<BalanceCorrection, BalanceCorrection['id']>(
    appDatabase.balanceCorrections as unknown as Table<BalanceCorrection, BalanceCorrection['id']>,
  ),
  cashMovements: createRepository<CashMovement, CashMovement['id']>(
    appDatabase.cashMovements as unknown as Table<CashMovement, CashMovement['id']>,
  ),
  optionalExpenses: createRepository<OptionalExpense, OptionalExpense['id']>(
    appDatabase.optionalExpenses as unknown as Table<OptionalExpense, OptionalExpense['id']>,
  ),
  affordabilityChecks: createRepository<AffordabilityCheck, AffordabilityCheck['id']>(
    appDatabase.affordabilityChecks as unknown as Table<AffordabilityCheck, AffordabilityCheck['id']>,
  ),
  categories: createRepository<Category, Category['id']>(
    appDatabase.categories as unknown as Table<Category, Category['id']>,
  ),
  settings: createRepository<Settings, Settings['id']>(
    appDatabase.settings as unknown as Table<Settings, Settings['id']>,
  ),
}
