export type ISODateString = string

export type IncomeStatus = 'planned' | 'received'
export type Recurrence = 'none' | 'monthly' | 'semi-monthly' | 'custom'
export type ObligationType = 'loan' | 'credit_card' | 'friend_debt' | 'rent' | 'utilities' | 'other'
export type ObligationPriority = 'critical' | 'high' | 'normal'
export type ExpenseNecessity = 'essential' | 'optional' | 'harmful'
export type CategoryKind = 'essential' | 'optional' | 'harmful' | 'other'
export type RoundingMode = 'floor' | 'nearest'
export type RiskLevel = 'safe' | 'warning' | 'danger'
export type AppLocale = 'en' | 'ru' | 'es'

export interface IncomeEvent {
  id: string
  title: string
  amount: number
  date: ISODateString
  status: IncomeStatus
  recurrence: Recurrence
  createdAt: string
  updatedAt: string
}

export interface Obligation {
  id: string
  title: string
  amount: number
  dueDate: ISODateString
  type: ObligationType
  priority: ObligationPriority
  recurrence: Exclude<Recurrence, 'semi-monthly'>
  createdAt: string
  updatedAt: string
}

export interface Expense {
  id: string
  amount: number
  date: ISODateString
  categoryId: string
  note?: string
  necessity: ExpenseNecessity
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  name: string
  kind: CategoryKind
  isSystem: boolean
}

export interface Settings {
  id: 'default'
  locale: AppLocale
  currency: string
  roundingMode: RoundingMode
  reserveBuffer: number
  forecastHorizonDays: number
  includeTodayInDivision: boolean
  lowDailyThreshold: number
}
