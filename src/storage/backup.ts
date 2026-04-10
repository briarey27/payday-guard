import type {
  Category,
  Expense,
  IncomeEvent,
  Obligation,
  Settings,
} from '@/domain/types'
import { appDatabase } from '@/storage/app-database'
import { repositories } from '@/storage/repositories'

export interface BackupPayload {
  version: 1
  exportedAt: string
  categories: Category[]
  expenses: Expense[]
  incomes: IncomeEvent[]
  obligations: Obligation[]
  settings: Settings[]
}

export async function exportBackup(): Promise<BackupPayload> {
  const [categories, expenses, incomes, obligations, settings] = await Promise.all([
    repositories.categories.list(),
    repositories.expenses.list(),
    repositories.incomes.list(),
    repositories.obligations.list(),
    repositories.settings.list(),
  ])

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    categories,
    expenses,
    incomes,
    obligations,
    settings,
  }
}

export async function importBackup(payload: BackupPayload) {
  await appDatabase.transaction(
    'rw',
    [
      appDatabase.categories,
      appDatabase.expenses,
      appDatabase.incomes,
      appDatabase.obligations,
      appDatabase.settings,
    ],
    async () => {
      await Promise.all([
        appDatabase.categories.clear(),
        appDatabase.expenses.clear(),
        appDatabase.incomes.clear(),
        appDatabase.obligations.clear(),
        appDatabase.settings.clear(),
      ])

      await Promise.all([
        appDatabase.categories.bulkPut(payload.categories),
        appDatabase.expenses.bulkPut(payload.expenses),
        appDatabase.incomes.bulkPut(payload.incomes),
        appDatabase.obligations.bulkPut(payload.obligations),
        appDatabase.settings.bulkPut(payload.settings),
      ])
    },
  )
}
