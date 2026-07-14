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
  { id: 'essential', name: 'Essential', kind: 'essential', isSystem: true },
  { id: 'optional', name: 'Optional', kind: 'optional', isSystem: true },
  { id: 'harmful', name: 'Harmful', kind: 'harmful', isSystem: true },
  { id: 'other', name: 'Other', kind: 'other', isSystem: true },
]
