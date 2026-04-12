import { createFinancialPlan } from '@/domain/engine/calculation-engine'
import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import type {
  Category,
  CategoryKind,
  Expense,
  ExpenseNecessity,
  IncomeEvent,
  IncomeStatus,
  ISODateString,
  Obligation,
  ObligationPriority,
  ObligationType,
  Recurrence,
  RoundingMode,
  Settings,
} from '@/domain/types'
import {
  DEFAULT_SETTINGS,
} from '@/domain/constants'
import {
  exportBackupJson as exportLocalBackupJson,
  importBackupJson as importLocalBackupJson,
} from '@/storage/backup'
import type { AppDataSnapshot } from '@/storage/contracts'
import { ensureBootstrapData } from '@/storage/bootstrap'
import { repositories } from '@/storage/repositories'
import { detectPreferredLocale } from '@/shared/i18n/locales'
import { toDateKey, todayKey } from '@/shared/lib/date'

export interface AppDataWithPlan extends AppDataSnapshot {
  snapshot: CalculationSnapshot
}

export interface CreateExpenseInput {
  amount: number
  categoryId: string
  note?: string
  date?: ISODateString
}

export interface CreateCategoryInput {
  name: string
  kind: CategoryKind
}

export interface UpdateCategoryInput extends CreateCategoryInput {
  id: string
}

export interface UpdateExpenseInput extends CreateExpenseInput {
  id: string
}

export interface CreateIncomeInput {
  title: string
  amount: number
  date?: ISODateString
  dayOfMonth?: number
  status: IncomeStatus
  recurrence: Recurrence
}

export interface UpdateIncomeInput extends CreateIncomeInput {
  id: string
}

export interface CreateObligationInput {
  title: string
  amount: number
  dueDate?: ISODateString
  dayOfMonth?: number
  type: ObligationType
  priority: ObligationPriority
  recurrence: Exclude<Recurrence, 'semi-monthly'>
  interestRate?: number
  remainingBalance?: number
}

export interface UpdateObligationInput extends CreateObligationInput {
  id: string
}

export interface UpdateSettingsInput {
  locale: Settings['locale']
  theme: Settings['theme']
  currency: string
  currentBalanceCorrection?: number
  roundingMode: RoundingMode
  reserveBuffer: number
  forecastHorizonDays: number
  includeTodayInDivision: boolean
  lowDailyThreshold: number
}

function makeUpdatedTimestamp() {
  return new Date().toISOString()
}

function normalizeCategoryName(name: string) {
  return name.trim()
}

function resolveExpenseNecessity(categoryKind?: 'essential' | 'optional' | 'harmful' | 'other'): ExpenseNecessity {
  if (categoryKind === 'essential' || categoryKind === 'optional' || categoryKind === 'harmful') {
    return categoryKind
  }

  return 'optional'
}

function buildExpenseRecord(input: CreateExpenseInput, data: AppDataSnapshot, referenceDate: ISODateString): Expense {
  const expenseDate = toDateKey(input.date ?? referenceDate)
  const category = data.categories.find((item) => item.id === input.categoryId)
  const timestamp = makeUpdatedTimestamp()

  return {
    id: crypto.randomUUID(),
    amount: input.amount,
    categoryId: input.categoryId,
    date: expenseDate,
    note: input.note?.trim() || undefined,
    necessity: resolveExpenseNecessity(category?.kind),
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function buildIncomeRecord(input: CreateIncomeInput): IncomeEvent {
  const incomeDate = input.date ? toDateKey(input.date) : undefined
  const timestamp = makeUpdatedTimestamp()

  return {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    amount: input.amount,
    date: incomeDate,
    dayOfMonth: input.dayOfMonth,
    status: input.status,
    recurrence: input.recurrence,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function buildUpdatedIncomeRecord(current: IncomeEvent, input: UpdateIncomeInput): IncomeEvent {
  return {
    ...current,
    title: input.title.trim(),
    amount: input.amount,
    date: input.date ? toDateKey(input.date) : undefined,
    dayOfMonth: input.dayOfMonth,
    status: input.status,
    recurrence: input.recurrence,
    updatedAt: makeUpdatedTimestamp(),
  }
}

function buildObligationRecord(input: CreateObligationInput): Obligation {
  const dueDate = input.dueDate ? toDateKey(input.dueDate) : undefined
  const timestamp = makeUpdatedTimestamp()

  return {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    amount: input.amount,
    dayOfMonth: input.dayOfMonth,
    dueDate,
    type: input.type,
    priority: input.priority,
    recurrence: input.recurrence,
    interestRate: input.interestRate,
    remainingBalance: input.remainingBalance,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function buildUpdatedObligationRecord(current: Obligation, input: UpdateObligationInput): Obligation {
  return {
    ...current,
    title: input.title.trim(),
    amount: input.amount,
    dayOfMonth: input.dayOfMonth,
    dueDate: input.dueDate ? toDateKey(input.dueDate) : undefined,
    type: input.type,
    priority: input.priority,
    recurrence: input.recurrence,
    interestRate: input.interestRate,
    remainingBalance: input.remainingBalance,
    updatedAt: makeUpdatedTimestamp(),
  }
}

function buildSettingsRecord(current: Settings, input: UpdateSettingsInput): Settings {
  const nextSettings: Settings = {
    ...current,
    locale: input.locale,
    theme: input.theme,
    currency: input.currency.trim().toUpperCase(),
    roundingMode: input.roundingMode,
    reserveBuffer: input.reserveBuffer,
    forecastHorizonDays: input.forecastHorizonDays,
    includeTodayInDivision: input.includeTodayInDivision,
    lowDailyThreshold: input.lowDailyThreshold,
  }

  if (typeof input.currentBalanceCorrection === 'number' && Number.isFinite(input.currentBalanceCorrection)) {
    nextSettings.balanceAnchorAmount = input.currentBalanceCorrection
    nextSettings.balanceAnchorUpdatedAt = new Date().toISOString()
  }

  return nextSettings
}

function normalizeSettingsRecord(settings: Settings): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    locale: settings.locale ?? detectPreferredLocale(),
  }
}

function ensureCategoryNameAvailable(categories: Category[], nextName: string, skipId?: string) {
  const normalized = nextName.trim().toLowerCase()

  if (!normalized) {
    throw new Error('Category name is required.')
  }

  const duplicate = categories.find(
    (category) => category.id !== skipId && category.name.trim().toLowerCase() === normalized,
  )

  if (duplicate) {
    throw new Error('A category with this name already exists.')
  }
}

function buildCategoryRecord(input: CreateCategoryInput): Category {
  return {
    id: crypto.randomUUID(),
    name: normalizeCategoryName(input.name),
    kind: input.kind,
    isSystem: false,
  }
}

function buildUpdatedCategoryRecord(current: Category, input: UpdateCategoryInput): Category {
  return {
    ...current,
    name: normalizeCategoryName(input.name),
    kind: input.kind,
  }
}

function buildPlanFromData(data: AppDataSnapshot, referenceDate: ISODateString): AppDataWithPlan {
  const snapshot = createFinancialPlan({
    today: referenceDate,
    expenses: data.expenses,
    incomes: data.incomes,
    obligations: data.obligations,
    settings: data.settings,
  })

  return {
    ...data,
    snapshot,
  }
}

async function reloadWithPlan(referenceDate: ISODateString) {
  return loadAppDataWithPlan(referenceDate)
}

async function writeAndReload(
  work: () => Promise<unknown>,
  referenceDate: ISODateString,
): Promise<AppDataWithPlan> {
  await ensureBootstrapData()
  await work()

  return reloadWithPlan(referenceDate)
}

async function withLoadedDataAndReload(
  work: (data: AppDataSnapshot) => Promise<unknown>,
  referenceDate: ISODateString,
): Promise<AppDataWithPlan> {
  const data = await loadAppData()
  await work(data)

  return reloadWithPlan(referenceDate)
}

export async function loadAppData(): Promise<AppDataSnapshot> {
  await ensureBootstrapData()

  const [categories, expenses, incomes, obligations, settings] = await Promise.all([
    repositories.categories.list(),
    repositories.expenses.list(),
    repositories.incomes.list(),
    repositories.obligations.list(),
    repositories.settings.get('default'),
  ])

  if (!settings) {
    throw new Error('Default settings are missing from the local store.')
  }

  return {
    categories,
    expenses,
    incomes,
    obligations,
    settings: normalizeSettingsRecord(settings),
  }
}

export async function loadAppDataWithPlan(referenceDate = todayKey()): Promise<AppDataWithPlan> {
  const data = await loadAppData()
  return buildPlanFromData(data, referenceDate)
}

export async function addExpenseAndRecalculate(
  input: CreateExpenseInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    await repositories.expenses.put(buildExpenseRecord(input, data, referenceDate))
  }, referenceDate)
}

export async function addCategoryAndRecalculate(
  input: CreateCategoryInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    ensureCategoryNameAvailable(data.categories, input.name)
    await repositories.categories.put(buildCategoryRecord(input))
  }, referenceDate)
}

export async function updateCategoryAndRecalculate(
  input: UpdateCategoryInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    const current = data.categories.find((category) => category.id === input.id)

    if (!current) {
      throw new Error('Category entry was not found.')
    }

    if (current.isSystem) {
      throw new Error('System categories cannot be edited.')
    }

    ensureCategoryNameAvailable(data.categories, input.name, input.id)
    await repositories.categories.put(buildUpdatedCategoryRecord(current, input))
  }, referenceDate)
}

export async function deleteCategoryAndRecalculate(
  id: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    const current = data.categories.find((category) => category.id === id)

    if (!current) {
      throw new Error('Category entry was not found.')
    }

    if (current.isSystem) {
      throw new Error('System categories cannot be deleted.')
    }

    if (data.expenses.some((expense) => expense.categoryId === id)) {
      throw new Error('This category is already used by saved expenses.')
    }

    await repositories.categories.delete(id)
  }, referenceDate)
}

export async function updateExpenseAndRecalculate(
  input: UpdateExpenseInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    const current = data.expenses.find((expense) => expense.id === input.id)

    if (!current) {
      throw new Error('Expense entry was not found.')
    }

    const nextExpense = {
      ...buildExpenseRecord(input, data, referenceDate),
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: makeUpdatedTimestamp(),
    }

    await repositories.expenses.put(nextExpense)
  }, referenceDate)
}

export async function deleteExpenseAndRecalculate(
  id: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.expenses.delete(id), referenceDate)
}

export async function addIncomeAndRecalculate(
  input: CreateIncomeInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.incomes.put(buildIncomeRecord(input)), referenceDate)
}

export async function updateIncomeAndRecalculate(
  input: UpdateIncomeInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(async () => {
    const current = await repositories.incomes.get(input.id)

    if (!current) {
      throw new Error('Income entry was not found.')
    }

    await repositories.incomes.put(buildUpdatedIncomeRecord(current, input))
  }, referenceDate)
}

export async function deleteIncomeAndRecalculate(
  id: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.incomes.delete(id), referenceDate)
}

export async function addObligationAndRecalculate(
  input: CreateObligationInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.obligations.put(buildObligationRecord(input)), referenceDate)
}

export async function updateObligationAndRecalculate(
  input: UpdateObligationInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(async () => {
    const current = await repositories.obligations.get(input.id)

    if (!current) {
      throw new Error('Obligation entry was not found.')
    }

    await repositories.obligations.put(buildUpdatedObligationRecord(current, input))
  }, referenceDate)
}

export async function deleteObligationAndRecalculate(
  id: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.obligations.delete(id), referenceDate)
}

export async function updateSettingsAndRecalculate(
  input: UpdateSettingsInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    await repositories.settings.put(buildSettingsRecord(data.settings, input))
  }, referenceDate)
}

export async function exportAppBackupJson(): Promise<string> {
  await ensureBootstrapData()
  return exportLocalBackupJson()
}

export async function importAppBackupJson(
  json: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => importLocalBackupJson(json), referenceDate)
}
