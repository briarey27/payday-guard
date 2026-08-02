export type ISODateString = string
export type ISODateTimeString = string

export type AppLocale = 'en' | 'ru' | 'es'
export type AppTheme = 'light' | 'dark'
export type CalculationMode = 'simple' | 'detailed'

export type CheckpointKind =
  | 'income'
  | 'mandatory_payment'
  | 'debt_payment'
  | 'rent'
  | 'bill'
  | 'saving_goal'
  | 'custom'

export type CheckpointEffect = 'inflow' | 'outflow' | 'target_reserve'
export type CheckpointStatus = 'planned' | 'completed' | 'skipped' | 'archived'
export type Recurrence = 'none' | 'monthly'
export type DebtProductType = 'installment_loan' | 'credit_card'

export interface SavingsGoalDetails {
  initialSavedAmount: number
}

export type DebtDetails =
  | {
      productType: 'installment_loan'
      payoffAmount: number
      plannedEndDate: ISODateString
    }
  | {
      productType: 'credit_card'
      payoffAmount?: never
      plannedEndDate?: never
    }

export interface FinancialCheckpoint {
  id: string
  title: string
  kind: CheckpointKind
  effect: CheckpointEffect
  amount: number
  date?: ISODateString
  dayOfMonth?: number
  recurrence: Recurrence
  status: CheckpointStatus
  debt?: DebtDetails
  goal?: SavingsGoalDetails
  linkedCashMovementId?: string
  resolvedAt?: ISODateTimeString
  createdAt: ISODateTimeString
  updatedAt: ISODateTimeString
}

export type CheckpointOccurrenceResolutionStatus = 'completed' | 'skipped'

export interface CheckpointOccurrenceResolution {
  id: string
  checkpointId: string
  occurrenceDate: ISODateString
  status: CheckpointOccurrenceResolutionStatus
  resolvedAt: ISODateTimeString
  resolutionKind?: 'checkpoint_occurrence' | 'goal_contribution'
  amount?: number
  plannedDate?: ISODateString
}

export type HistoryUndoAction =
  | 'balance_correction_saved'
  | 'cash_movement_saved'
  | 'checkpoint_resolved'
  | 'daily_check_in_saved'
  | 'optional_expense_saved'
  | 'checkpoint_occurrence_resolved'

export type HistoryUndoEntity =
  | 'balanceCorrections'
  | 'cashMovements'
  | 'financialCheckpoints'
  | 'dailyCheckIns'
  | 'optionalExpenses'
  | 'checkpointOccurrenceResolutions'

export interface HistoryUndoEntry {
  id: string
  action: HistoryUndoAction
  entity: HistoryUndoEntity
  entityId: string
  previousValueJson?: string
  sequence: number
  createdAt: ISODateTimeString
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
  date?: ISODateString
  dateTime: ISODateTimeString
  categoryId?: string
  necessity: ExpenseNecessity
  dailyLimitSnapshot?: number
  note?: string
  createdAt: ISODateTimeString
  updatedAt: ISODateTimeString
}

export type CashMovementDirection = 'inflow' | 'outflow'
export type CashMovementFundingSource = 'daily_limit' | 'financial_protection'

export interface CashMovement {
  id: string
  direction: CashMovementDirection
  amount: number
  dateTime: ISODateTimeString
  note?: string
  fundingSource?: CashMovementFundingSource
  borrowingRepaymentCheckpointId?: string
  createdAt: ISODateTimeString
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
  displayName?: string
  locale: AppLocale
  theme: AppTheme
  calculationMode: CalculationMode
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

export type GuidanceProgressStatus = 'completed' | 'dismissed'

export interface GuidanceProgress {
  id: string
  campaignId: string
  version: number
  status: GuidanceProgressStatus
  shownAt: ISODateTimeString
  updatedAt: ISODateTimeString
}

export interface Category {
  id: string
  name: string
  kind: CategoryKind
  isSystem: boolean
}
