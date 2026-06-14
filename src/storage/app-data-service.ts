import { createFinancialPlan, simulatePurchase } from '@/domain/engine/calculation-engine'
import type { AffordabilityResult, CalculationSnapshot } from '@/domain/engine/calculation-engine'
import type {
  BalanceCorrection,
  BalanceCorrectionReason,
  CategoryKind,
  CheckpointEffect,
  CheckpointKind,
  CheckpointPriority,
  CheckpointStatus,
  DailyCheckIn,
  DailyCheckInStatus,
  FinancialCheckpoint,
  ISODateString,
  OptionalExpense,
  Recurrence,
  RoundingMode,
  Settings,
} from '@/domain/types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import {
  exportBackupJson as exportLocalBackupJson,
  importBackupJson as importLocalBackupJson,
  resetAppData as resetLocalAppData,
} from '@/storage/backup'
import type { AppDataSnapshot } from '@/storage/contracts'
import { clearBootstrapResetMarker, ensureBootstrapData } from '@/storage/bootstrap'
import { repositories } from '@/storage/repositories'
import { detectPreferredLocale } from '@/shared/i18n/locales'
import { compareDateKeys, toDateKey, todayKey } from '@/shared/lib/date'

export interface AppDataWithPlan extends AppDataSnapshot {
  snapshot: CalculationSnapshot
}

export interface CreateCheckpointInput {
  title: string
  kind: CheckpointKind
  effect: CheckpointEffect
  amount: number
  date?: ISODateString
  dayOfMonth?: number
  recurrence: Recurrence
  priority: CheckpointPriority
  status?: CheckpointStatus
}

export interface UpdateCheckpointInput extends CreateCheckpointInput {
  id: string
  status: CheckpointStatus
}

export interface CreateBalanceCorrectionInput {
  amount: number
  reason?: BalanceCorrectionReason
  note?: string
  dateTime?: string
}

export interface SaveDailyCheckInInput {
  date?: ISODateString
  status: DailyCheckInStatus
  dailyLimitSnapshot: number
  deltaAmount?: number
  note?: string
  recordedAt?: string
}

export interface CreateOptionalExpenseInput {
  amount: number
  dateTime?: string
  categoryId?: string
  necessity?: OptionalExpense['necessity']
  note?: string
}

export interface CreateCategoryInput {
  name: string
  kind: CategoryKind
}

export interface UpdateCategoryInput extends CreateCategoryInput {
  id: string
}

export interface UpdateSettingsInput {
  locale: Settings['locale']
  theme: Settings['theme']
  activePlanningTargetId?: string
  roundingMode: RoundingMode
  reserveBuffer: number
  forecastHorizonDays: number
  includeTodayAsSpendDay: boolean
  lowDailyThreshold: number
  missedCheckInGraceDays: number
  missedCheckInPolicy: Settings['missedCheckInPolicy']
}

export interface PurchaseSimulationInput {
  amount: number
  date?: ISODateString
  note?: string
  categoryId?: string
}

function makeTimestamp() {
  return new Date().toISOString()
}

function normalizeText(value: string) {
  return value.trim()
}

function buildCheckpointRecord(input: CreateCheckpointInput): FinancialCheckpoint {
  const timestamp = makeTimestamp()

  return {
    id: crypto.randomUUID(),
    title: normalizeText(input.title),
    kind: input.kind,
    effect: input.effect,
    amount: input.amount,
    date: input.date ? toDateKey(input.date) : undefined,
    dayOfMonth: input.dayOfMonth,
    recurrence: input.recurrence,
    priority: input.priority,
    status: input.status ?? 'planned',
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function buildUpdatedCheckpointRecord(current: FinancialCheckpoint, input: UpdateCheckpointInput): FinancialCheckpoint {
  return {
    ...current,
    title: normalizeText(input.title),
    kind: input.kind,
    effect: input.effect,
    amount: input.amount,
    date: input.date ? toDateKey(input.date) : undefined,
    dayOfMonth: input.dayOfMonth,
    recurrence: input.recurrence,
    priority: input.priority,
    status: input.status,
    updatedAt: makeTimestamp(),
  }
}

function buildBalanceCorrectionRecord(input: CreateBalanceCorrectionInput): BalanceCorrection {
  const timestamp = input.dateTime ?? makeTimestamp()

  return {
    id: crypto.randomUUID(),
    amount: input.amount,
    dateTime: timestamp,
    reason: input.reason ?? 'manual_correction',
    note: input.note?.trim() || undefined,
    createdAt: timestamp,
  }
}

function getEstimatedSpendAmount(input: SaveDailyCheckInInput) {
  const deltaAmount = input.deltaAmount ?? 0

  if (input.status === 'under_limit') {
    return Math.max(0, input.dailyLimitSnapshot - deltaAmount)
  }

  if (input.status === 'over_limit') {
    return input.dailyLimitSnapshot + deltaAmount
  }

  return input.dailyLimitSnapshot
}

function buildDailyCheckInRecord(input: SaveDailyCheckInInput, existing?: DailyCheckIn): DailyCheckIn {
  const timestamp = input.recordedAt ?? makeTimestamp()

  return {
    id: existing?.id ?? crypto.randomUUID(),
    date: toDateKey(input.date ?? todayKey()),
    recordedAt: timestamp,
    status: input.status,
    dailyLimitSnapshot: input.dailyLimitSnapshot,
    deltaAmount: input.deltaAmount,
    estimatedSpendAmount: getEstimatedSpendAmount(input),
    note: input.note?.trim() || undefined,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  }
}

function buildOptionalExpenseRecord(input: CreateOptionalExpenseInput): OptionalExpense {
  const timestamp = makeTimestamp()

  return {
    id: crypto.randomUUID(),
    amount: input.amount,
    dateTime: input.dateTime ?? timestamp,
    categoryId: input.categoryId,
    necessity: input.necessity ?? 'unknown',
    note: input.note?.trim() || undefined,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function buildSettingsRecord(current: Settings, input: UpdateSettingsInput): Settings {
  return {
    ...current,
    locale: input.locale,
    theme: input.theme,
    activePlanningTargetId: input.activePlanningTargetId || undefined,
    roundingMode: input.roundingMode,
    reserveBuffer: input.reserveBuffer,
    forecastHorizonDays: input.forecastHorizonDays,
    includeTodayAsSpendDay: input.includeTodayAsSpendDay,
    lowDailyThreshold: input.lowDailyThreshold,
    missedCheckInGraceDays: input.missedCheckInGraceDays,
    missedCheckInPolicy: input.missedCheckInPolicy,
    updatedAt: makeTimestamp(),
  }
}

function normalizeSettingsRecord(settings: Settings): Settings {
  const timestamp = makeTimestamp()

  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    locale: settings.locale ?? detectPreferredLocale(),
    createdAt: settings.createdAt ?? timestamp,
    updatedAt: settings.updatedAt ?? timestamp,
  }
}

function selectFirstRunPlanningTarget(data: AppDataSnapshot, referenceDate: ISODateString) {
  if (data.settings.activePlanningTargetId) {
    return null
  }

  return [...data.financialCheckpoints]
    .filter((checkpoint) => {
      if (checkpoint.status !== 'planned' || !checkpoint.date) {
        return false
      }

      const isTarget = checkpoint.effect === 'target_reserve'
      const isImportant = checkpoint.priority === 'critical' || checkpoint.priority === 'high'

      return (isTarget || isImportant) && compareDateKeys(toDateKey(checkpoint.date), referenceDate) >= 0
    })
    .sort((left, right) => compareDateKeys(left.date ?? referenceDate, right.date ?? referenceDate))[0] ?? null
}

async function persistFirstRunPlanningTarget(data: AppDataSnapshot, referenceDate: ISODateString) {
  const selected = selectFirstRunPlanningTarget(data, referenceDate)

  if (!selected) {
    return data
  }

  const nextSettings = {
    ...data.settings,
    activePlanningTargetId: selected.id,
    updatedAt: makeTimestamp(),
  }

  await repositories.settings.put(nextSettings)

  return {
    ...data,
    settings: nextSettings,
  }
}

function buildPlanFromData(data: AppDataSnapshot, referenceDate: ISODateString): AppDataWithPlan {
  const snapshot = createFinancialPlan({
    today: referenceDate,
    checkpoints: data.financialCheckpoints,
    balanceCorrections: data.balanceCorrections,
    dailyCheckIns: data.dailyCheckIns,
    optionalExpenses: data.optionalExpenses,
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
  const data = await loadAppData(referenceDate)
  await work(data)

  return reloadWithPlan(referenceDate)
}

export async function loadAppData(referenceDate = todayKey()): Promise<AppDataSnapshot> {
  await ensureBootstrapData()

  const [
    financialCheckpoints,
    dailyCheckIns,
    balanceCorrections,
    optionalExpenses,
    affordabilityChecks,
    categories,
    settings,
  ] = await Promise.all([
    repositories.financialCheckpoints.list(),
    repositories.dailyCheckIns.list(),
    repositories.balanceCorrections.list(),
    repositories.optionalExpenses.list(),
    repositories.affordabilityChecks.list(),
    repositories.categories.list(),
    repositories.settings.get('default'),
  ])

  if (!settings) {
    throw new Error('Default settings are missing from the local store.')
  }

  const data = {
    financialCheckpoints,
    dailyCheckIns,
    balanceCorrections,
    optionalExpenses,
    affordabilityChecks,
    categories,
    settings: normalizeSettingsRecord(settings),
  }

  return persistFirstRunPlanningTarget(data, referenceDate)
}

export async function loadAppDataWithPlan(referenceDate = todayKey()): Promise<AppDataWithPlan> {
  const data = await loadAppData(referenceDate)
  return buildPlanFromData(data, referenceDate)
}

export async function addCheckpointAndRecalculate(
  input: CreateCheckpointInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.financialCheckpoints.put(buildCheckpointRecord(input)), referenceDate)
}

export async function updateCheckpointAndRecalculate(
  input: UpdateCheckpointInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(async () => {
    const current = await repositories.financialCheckpoints.get(input.id)

    if (!current) {
      throw new Error('Checkpoint was not found.')
    }

    await repositories.financialCheckpoints.put(buildUpdatedCheckpointRecord(current, input))
  }, referenceDate)
}

export async function deleteCheckpointAndRecalculate(
  id: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.financialCheckpoints.delete(id), referenceDate)
}

export async function addBalanceCorrectionAndRecalculate(
  input: CreateBalanceCorrectionInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.balanceCorrections.put(buildBalanceCorrectionRecord(input)), referenceDate)
}

export async function saveDailyCheckInAndRecalculate(
  input: SaveDailyCheckInInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    const date = toDateKey(input.date ?? referenceDate)
    const existing = data.dailyCheckIns.find((checkIn) => checkIn.date === date)
    await repositories.dailyCheckIns.put(buildDailyCheckInRecord({ ...input, date }, existing))
  }, referenceDate)
}

export async function addOptionalExpenseAndRecalculate(
  input: CreateOptionalExpenseInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.optionalExpenses.put(buildOptionalExpenseRecord(input)), referenceDate)
}

function normalizeCategoryName(name: string) {
  return name.trim()
}

export async function addCategoryAndRecalculate(
  input: CreateCategoryInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(
    () =>
      repositories.categories.put({
        id: crypto.randomUUID(),
        name: normalizeCategoryName(input.name),
        kind: input.kind,
        isSystem: false,
      }),
    referenceDate,
  )
}

export async function updateCategoryAndRecalculate(
  input: UpdateCategoryInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(async () => {
    const current = await repositories.categories.get(input.id)

    if (!current) {
      throw new Error('Category was not found.')
    }

    if (current.isSystem) {
      throw new Error('System categories cannot be edited.')
    }

    await repositories.categories.put({
      ...current,
      name: normalizeCategoryName(input.name),
      kind: input.kind,
    })
  }, referenceDate)
}

export async function deleteCategoryAndRecalculate(
  id: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => repositories.categories.delete(id), referenceDate)
}

export async function updateSettingsAndRecalculate(
  input: UpdateSettingsInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    await repositories.settings.put(buildSettingsRecord(data.settings, input))
  }, referenceDate)
}

export async function simulatePurchaseWithPlan(
  input: PurchaseSimulationInput,
  referenceDate = todayKey(),
): Promise<AffordabilityResult> {
  const data = await loadAppData(referenceDate)

  return simulatePurchase(
    {
      today: referenceDate,
      checkpoints: data.financialCheckpoints,
      balanceCorrections: data.balanceCorrections,
      dailyCheckIns: data.dailyCheckIns,
      optionalExpenses: data.optionalExpenses,
      settings: data.settings,
    },
    input,
  )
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

export async function resetAppDataAndRecalculate(
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  clearBootstrapResetMarker()
  await resetLocalAppData()

  return reloadWithPlan(referenceDate)
}
