import type {
  Category,
  Expense,
  IncomeEvent,
  Obligation,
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
  categories: Repository<Category, Category['id']>
  expenses: Repository<Expense, Expense['id']>
  incomes: Repository<IncomeEvent, IncomeEvent['id']>
  obligations: Repository<Obligation, Obligation['id']>
  settings: Repository<Settings, Settings['id']>
}

export interface AppDataSnapshot {
  categories: Category[]
  expenses: Expense[]
  incomes: IncomeEvent[]
  obligations: Obligation[]
  settings: Settings
}
