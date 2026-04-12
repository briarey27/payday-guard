import { DEFAULT_SETTINGS, SYSTEM_CATEGORIES } from '@/domain/constants'
import type {
  AppLocale,
  Expense,
  IncomeEvent,
  Obligation,
  Settings,
} from '@/domain/types'
import { addDays, todayKey } from '@/shared/lib/date'

export interface DemoScenario {
  expenses: Expense[]
  incomes: IncomeEvent[]
  obligations: Obligation[]
  settings: Settings
}

function makeTimestamp(date: string) {
  return `${date}T08:00:00.000Z`
}

export function buildDemoScenario(locale: AppLocale = DEFAULT_SETTINGS.locale, anchorDate = todayKey()): DemoScenario {
  const receivedIncomeDate = addDays(anchorDate, -2)
  const nextIncomeDate = addDays(anchorDate, 12)
  const laterIncomeDate = addDays(anchorDate, 26)

  const incomes: IncomeEvent[] = [
    {
      id: 'income-current-paycheck',
      title: 'Primary paycheck',
      amount: 3000,
      date: receivedIncomeDate,
      status: 'received',
      recurrence: 'semi-monthly',
      createdAt: makeTimestamp(receivedIncomeDate),
      updatedAt: makeTimestamp(receivedIncomeDate),
    },
    {
      id: 'income-next-paycheck',
      title: 'Primary paycheck',
      amount: 3000,
      date: nextIncomeDate,
      status: 'planned',
      recurrence: 'semi-monthly',
      createdAt: makeTimestamp(nextIncomeDate),
      updatedAt: makeTimestamp(nextIncomeDate),
    },
    {
      id: 'income-following-paycheck',
      title: 'Primary paycheck',
      amount: 3000,
      date: laterIncomeDate,
      status: 'planned',
      recurrence: 'semi-monthly',
      createdAt: makeTimestamp(laterIncomeDate),
      updatedAt: makeTimestamp(laterIncomeDate),
    },
  ]

  const obligations: Obligation[] = [
    {
      id: 'obligation-rent',
      title: 'Rent',
      amount: 1000,
      dueDate: addDays(anchorDate, 3),
      type: 'rent',
      priority: 'critical',
      recurrence: 'monthly',
      createdAt: makeTimestamp(anchorDate),
      updatedAt: makeTimestamp(anchorDate),
    },
    {
      id: 'obligation-credit-card',
      title: 'Credit card',
      amount: 1000,
      dueDate: addDays(anchorDate, 10),
      type: 'credit_card',
      priority: 'high',
      recurrence: 'monthly',
      createdAt: makeTimestamp(anchorDate),
      updatedAt: makeTimestamp(anchorDate),
    },
    {
      id: 'obligation-personal-loan',
      title: 'Personal loan',
      amount: 1000,
      dueDate: addDays(anchorDate, 18),
      type: 'loan',
      priority: 'high',
      recurrence: 'monthly',
      createdAt: makeTimestamp(anchorDate),
      updatedAt: makeTimestamp(anchorDate),
    },
    {
      id: 'obligation-utilities',
      title: 'Utilities',
      amount: 500,
      dueDate: addDays(anchorDate, 24),
      type: 'utilities',
      priority: 'normal',
      recurrence: 'monthly',
      createdAt: makeTimestamp(anchorDate),
      updatedAt: makeTimestamp(anchorDate),
    },
  ]

  const expenses: Expense[] = [
    {
      id: 'expense-groceries-demo',
      amount: 350,
      date: addDays(anchorDate, -1),
      categoryId: 'groceries',
      necessity: 'essential',
      note: 'Groceries',
      createdAt: makeTimestamp(anchorDate),
      updatedAt: makeTimestamp(anchorDate),
    },
    {
      id: 'expense-transport-demo',
      amount: 200,
      date: anchorDate,
      categoryId: 'transport',
      necessity: 'essential',
      note: 'Fuel and metro',
      createdAt: makeTimestamp(anchorDate),
      updatedAt: makeTimestamp(anchorDate),
    },
    {
      id: 'expense-takeout-demo',
      amount: 450,
      date: anchorDate,
      categoryId: 'takeout',
      necessity: 'optional',
      note: 'Impulse dinner',
      createdAt: makeTimestamp(anchorDate),
      updatedAt: makeTimestamp(anchorDate),
    },
  ]

  return {
    expenses,
    incomes,
    obligations,
    settings: {
      ...DEFAULT_SETTINGS,
      locale,
    },
  }
}

export function getSystemCategories() {
  return SYSTEM_CATEGORIES
}
