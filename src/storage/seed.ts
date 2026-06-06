import { DEFAULT_SETTINGS, SYSTEM_CATEGORIES } from '@/domain/constants'
import type {
  AppLocale,
  BalanceCorrection,
  FinancialCheckpoint,
  OptionalExpense,
  Settings,
} from '@/domain/types'
import { addDays, todayKey } from '@/shared/lib/date'

export interface DemoScenario {
  financialCheckpoints: FinancialCheckpoint[]
  balanceCorrections: BalanceCorrection[]
  optionalExpenses: OptionalExpense[]
  settings: Settings
}

function makeTimestamp(date: string) {
  return `${date}T08:00:00.000Z`
}

export function buildDemoScenario(locale: AppLocale = DEFAULT_SETTINGS.locale, anchorDate = todayKey()): DemoScenario {
  const timestamp = makeTimestamp(anchorDate)

  return {
    financialCheckpoints: [
      {
        id: 'demo-income-next',
        title: 'Primary paycheck',
        kind: 'income',
        effect: 'inflow',
        amount: 3000,
        date: addDays(anchorDate, 14),
        recurrence: 'none',
        priority: 'critical',
        status: 'planned',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      {
        id: 'demo-rent',
        title: 'Rent',
        kind: 'rent',
        effect: 'outflow',
        amount: 1000,
        date: addDays(anchorDate, 4),
        recurrence: 'none',
        priority: 'critical',
        status: 'planned',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      {
        id: 'demo-debt',
        title: 'Debt payment',
        kind: 'debt_payment',
        effect: 'outflow',
        amount: 1000,
        date: addDays(anchorDate, 11),
        recurrence: 'none',
        priority: 'high',
        status: 'planned',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],
    balanceCorrections: [
      {
        id: 'demo-initial-balance',
        amount: 3000,
        dateTime: timestamp,
        reason: 'initial_setup',
        createdAt: timestamp,
      },
    ],
    optionalExpenses: [],
    settings: {
      ...DEFAULT_SETTINGS,
      locale,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  }
}

export function getSystemCategories() {
  return SYSTEM_CATEGORIES
}
