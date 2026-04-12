import type { Category, Settings } from '@/domain/types'

export const DEFAULT_SETTINGS: Settings = {
  id: 'default',
  locale: 'en',
  theme: 'light',
  currency: 'USD',
  roundingMode: 'floor',
  reserveBuffer: 0,
  forecastHorizonDays: 35,
  includeTodayInDivision: true,
  lowDailyThreshold: 25,
}

export const SYSTEM_CATEGORIES: Category[] = [
  { id: 'groceries', name: 'Groceries', kind: 'essential', isSystem: true },
  { id: 'transport', name: 'Transport', kind: 'essential', isSystem: true },
  { id: 'household', name: 'Household', kind: 'essential', isSystem: true },
  { id: 'fun', name: 'Fun', kind: 'optional', isSystem: true },
  { id: 'takeout', name: 'Takeout', kind: 'optional', isSystem: true },
  { id: 'impulse', name: 'Impulse', kind: 'harmful', isSystem: true },
  { id: 'other', name: 'Other', kind: 'other', isSystem: true },
]
