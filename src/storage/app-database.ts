import Dexie, { type EntityTable } from 'dexie'

import type {
  Category,
  Expense,
  IncomeEvent,
  Obligation,
  Settings,
} from '@/domain/types'

export class PaydayGuardDatabase extends Dexie {
  categories!: EntityTable<Category, 'id'>
  expenses!: EntityTable<Expense, 'id'>
  incomes!: EntityTable<IncomeEvent, 'id'>
  obligations!: EntityTable<Obligation, 'id'>
  settings!: EntityTable<Settings, 'id'>

  constructor() {
    super('payday-guard')

    this.version(1).stores({
      incomes: 'id, date, status',
      obligations: 'id, dueDate, priority',
      expenses: 'id, date, categoryId',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })

    this.version(2).stores({
      incomes: 'id, date, status, dayOfMonth',
      obligations: 'id, dueDate, priority, dayOfMonth, type',
      expenses: 'id, date, categoryId',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })
  }
}

export const appDatabase = new PaydayGuardDatabase()
