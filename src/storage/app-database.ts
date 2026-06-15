import Dexie, { type EntityTable } from 'dexie'

import type {
  AffordabilityCheck,
  BalanceCorrection,
  Category,
  DailyCheckIn,
  FinancialCheckpoint,
  OptionalExpense,
  Settings,
} from '@/domain/types'

export class PaydayGuardDatabase extends Dexie {
  financialCheckpoints!: EntityTable<FinancialCheckpoint, 'id'>
  dailyCheckIns!: EntityTable<DailyCheckIn, 'id'>
  balanceCorrections!: EntityTable<BalanceCorrection, 'id'>
  optionalExpenses!: EntityTable<OptionalExpense, 'id'>
  affordabilityChecks!: EntityTable<AffordabilityCheck, 'id'>
  categories!: EntityTable<Category, 'id'>
  settings!: EntityTable<Settings, 'id'>

  constructor() {
    super('payday-guard')

    this.version(1).stores({
      incomes: 'id, date, status',
      obligations: 'id, dueDate',
      expenses: 'id, date, categoryId',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })

    this.version(2).stores({
      incomes: 'id, date, status, dayOfMonth',
      obligations: 'id, dueDate, dayOfMonth, type',
      expenses: 'id, date, categoryId',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })

    this.version(3).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })

    this.version(4).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })
  }
}

export const appDatabase = new PaydayGuardDatabase()
