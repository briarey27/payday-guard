import type { Category, Settings } from '@/domain/types'

const DEFAULT_TIMESTAMP = '1970-01-01T00:00:00.000Z'

export const DEFAULT_SETTINGS: Settings = {
  id: 'default',
  displayName: undefined,
  locale: 'en',
  theme: 'light',
  calculationMode: 'simple',
  activePlanningTargetId: undefined,
  reserveBuffer: 0,
  lowDailyThreshold: 10,
  forecastHorizonDays: 35,
  roundingMode: 'floor',
  includeTodayAsSpendDay: true,
  missedCheckInGraceDays: 2,
  missedCheckInPolicy: 'ask_for_balance_correction',
  createdAt: DEFAULT_TIMESTAMP,
  updatedAt: DEFAULT_TIMESTAMP,
}

export const SYSTEM_CATEGORIES: Category[] = [
  { id: 'groceries', name: 'Groceries', kind: 'essential', isSystem: true },
  { id: 'transport', name: 'Transport', kind: 'essential', isSystem: true },
  { id: 'fun', name: 'Fun', kind: 'optional', isSystem: true },
  { id: 'household', name: 'Household', kind: 'essential', isSystem: true },
  { id: 'takeout', name: 'Bars and restaurants', kind: 'optional', isSystem: true },
  { id: 'work_lunch', name: 'Work lunch', kind: 'essential', isSystem: true },
  { id: 'sport', name: 'Sport', kind: 'optional', isSystem: true },
  { id: 'impulse', name: 'Habits', kind: 'harmful', isSystem: true },
  { id: 'other', name: 'Other', kind: 'other', isSystem: true },
]
