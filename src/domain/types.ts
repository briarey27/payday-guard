export type ISODateString = string
export type ISODateTimeString = string

export type AppLocale = 'en' | 'ru' | 'es'
export type AppTheme = 'light' | 'dark'

export type CheckpointKind =
  | 'income'
  | 'mandatory_payment'
  | 'debt_payment'
  | 'rent'
  | 'bill'
  | 'saving_goal'
  | 'custom'

export type CheckpointEffect = 'inflow' | 'outflow' | 'target_reserve'
export type CheckpointPriority = 'critical' | 'high' | 'normal'
export type CheckpointStatus = 'planned' | 'completed' | 'skipped' | 'archived'
export type Recurrence = 'none' | 'monthly'

export interface FinancialCheckpoint {
  id: string
  title: string
  kind: CheckpointKind
  effect: CheckpointEffect
  amount: number
  date?: ISODateString
  dayOfMonth?: number
  recurrence: Recurrence
  priority: CheckpointPriority
  status: CheckpointStatus
  createdAt: ISODateTimeString
  updatedAt: ISODateTimeString
}

export type BalanceCorrectionReason =
  | 'initial_setup'
  | 'manual_correction'
  | 'missed_checkins'
  | 'real_balance_changed'

export interface BalanceCorrection {
  id: string
  amount: number
  dateTime: ISODateTimeString
  reason: BalanceCorrectionReason
  note?: string
  createdAt: ISODateTimeString
}

export type DailyCheckInStatus = 'within_limit' | 'under_limit' | 'over_limit'

export interface DailyCheckIn {
  id: string
  date: ISODateString
  recordedAt: ISODateTimeString
  status: DailyCheckInStatus
  dailyLimitSnapshot: number
  deltaAmount?: number
  estimatedSpendAmount: number
  note?: string
  createdAt: ISODateTimeString
  updatedAt: ISODateTimeString
}

export type ExpenseNecessity = 'essential' | 'optional' | 'harmful' | 'unknown'
export type CategoryKind = 'essential' | 'optional' | 'harmful' | 'other'

export interface OptionalExpense {
  id: string
  amount: number
  dateTime: ISODateTimeString
  categoryId?: string
  necessity: ExpenseNecessity
  note?: string
  createdAt: ISODateTimeString
  updatedAt: ISODateTimeString
}

export interface AffordabilityCheck {
  id: string
  amount: number
  dateTime: ISODateTimeString
  isTechnicallyAffordable: boolean
  isPracticallyDangerous: boolean
  dailyLimitBeforePurchase: number
  dailyLimitAfterPurchase: number
  minProjectedSurplusAfterPurchase: number
  firstNegativeDate?: string
  message: string
  createdAt: ISODateTimeString
}

export type RoundingMode = 'floor' | 'nearest'
export type MissedCheckInPolicy = 'warn_only' | 'ask_for_balance_correction'
export type RiskLevel = 'safe' | 'warning' | 'danger'
export type BalanceConfidence = 'fresh' | 'acceptable' | 'stale' | 'unknown'

export interface Settings {
  id: 'default'
  locale: AppLocale
  theme: AppTheme
  currency: string
  activePlanningTargetId?: string
  reserveBuffer: number
  lowDailyThreshold: number
  forecastHorizonDays: number
  roundingMode: RoundingMode
  includeTodayAsSpendDay: boolean
  missedCheckInGraceDays: number
  missedCheckInPolicy: MissedCheckInPolicy
  createdAt: ISODateTimeString
  updatedAt: ISODateTimeString
}

export interface Category {
  id: string
  name: string
  kind: CategoryKind
  isSystem: boolean
}
