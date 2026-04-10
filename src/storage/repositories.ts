import type { Table } from 'dexie'

import type {
  Category,
  Expense,
  IncomeEvent,
  Obligation,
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
  categories: createRepository<Category, Category['id']>(
    appDatabase.categories as unknown as Table<Category, Category['id']>,
  ),
  expenses: createRepository<Expense, Expense['id']>(
    appDatabase.expenses as unknown as Table<Expense, Expense['id']>,
  ),
  incomes: createRepository<IncomeEvent, IncomeEvent['id']>(
    appDatabase.incomes as unknown as Table<IncomeEvent, IncomeEvent['id']>,
  ),
  obligations: createRepository<Obligation, Obligation['id']>(
    appDatabase.obligations as unknown as Table<Obligation, Obligation['id']>,
  ),
  settings: createRepository<Settings, Settings['id']>(
    appDatabase.settings as unknown as Table<Settings, Settings['id']>,
  ),
}
