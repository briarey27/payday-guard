import { z } from 'zod'

import type {
  AffordabilityCheck,
  BalanceCorrection,
  CashMovement,
  Category,
  CheckpointOccurrenceResolution,
  DailyCheckIn,
  FinancialCheckpoint,
  HistoryUndoEntry,
  OptionalExpense,
  Settings,
} from '@/domain/types'
import { normalizeDailyCheckIns } from '@/domain/daily-check-ins'
import { appDatabase } from '@/storage/app-database'
import type { AppDataSnapshot } from '@/storage/contracts'
import { repositories } from '@/storage/repositories'

export interface BackupPayload {
  version: 11
  exportedAt: string
  financialCheckpoints: FinancialCheckpoint[]
  historyUndoEntries: HistoryUndoEntry[]
  checkpointOccurrenceResolutions: CheckpointOccurrenceResolution[]
  dailyCheckIns: DailyCheckIn[]
  balanceCorrections: BalanceCorrection[]
  cashMovements: CashMovement[]
  optionalExpenses: OptionalExpense[]
  affordabilityChecks: AffordabilityCheck[]
  categories: Category[]
  settings: Settings[]
}

const checkpointSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: z.enum(['income', 'mandatory_payment', 'debt_payment', 'rent', 'bill', 'saving_goal', 'custom']),
  effect: z.enum(['inflow', 'outflow', 'target_reserve']),
  amount: z.number(),
  date: z.string().optional(),
  dayOfMonth: z.number().int().min(1).max(31).optional(),
  recurrence: z.enum(['none', 'monthly']),
  status: z.enum(['planned', 'completed', 'skipped', 'archived']),
  debt: z.discriminatedUnion('productType', [
    z.object({
      productType: z.literal('installment_loan'),
      payoffAmount: z.number().positive(),
      plannedEndDate: z.string(),
    }),
    z.object({ productType: z.literal('credit_card') }),
  ]).optional(),
  goal: z.object({
    initialSavedAmount: z.number().nonnegative(),
  }).optional(),
  linkedCashMovementId: z.string().optional(),
  resolvedAt: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const balanceCorrectionSchema = z.object({
  id: z.string(),
  amount: z.number(),
  dateTime: z.string(),
  reason: z.enum(['initial_setup', 'manual_correction', 'missed_checkins', 'real_balance_changed']),
  note: z.string().optional(),
  createdAt: z.string(),
})

const cashMovementSchema = z.object({
  id: z.string(),
  direction: z.enum(['inflow', 'outflow']),
  amount: z.number().positive(),
  dateTime: z.string(),
  note: z.string().optional(),
  fundingSource: z.enum(['daily_limit', 'financial_protection']).optional(),
  borrowingRepaymentCheckpointId: z.string().optional(),
  createdAt: z.string(),
})

const checkpointOccurrenceResolutionSchema = z.object({
  id: z.string(),
  checkpointId: z.string(),
  occurrenceDate: z.string(),
  status: z.enum(['completed', 'skipped']),
  resolvedAt: z.string(),
  resolutionKind: z.enum(['checkpoint_occurrence', 'goal_contribution']).optional(),
  amount: z.number().positive().optional(),
  plannedDate: z.string().optional(),
})

const historyUndoEntrySchema = z.object({
  id: z.string(),
  action: z.enum([
    'balance_correction_saved',
    'cash_movement_saved',
    'checkpoint_resolved',
    'daily_check_in_saved',
    'optional_expense_saved',
    'checkpoint_occurrence_resolved',
  ]),
  entity: z.enum([
    'balanceCorrections',
    'cashMovements',
    'financialCheckpoints',
    'dailyCheckIns',
    'optionalExpenses',
    'checkpointOccurrenceResolutions',
  ]),
  entityId: z.string(),
  previousValueJson: z.string().optional(),
  sequence: z.number(),
  createdAt: z.string(),
})

const dailyCheckInSchema = z.object({
  id: z.string(),
  date: z.string(),
  recordedAt: z.string(),
  status: z.enum(['within_limit', 'under_limit', 'over_limit']),
  dailyLimitSnapshot: z.number(),
  deltaAmount: z.number().optional(),
  estimatedSpendAmount: z.number(),
  note: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const optionalExpenseSchema = z.object({
  id: z.string(),
  amount: z.number(),
  date: z.string().optional(),
  dateTime: z.string(),
  categoryId: z.string().optional(),
  necessity: z.enum(['essential', 'optional', 'harmful', 'unknown']),
  dailyLimitSnapshot: z.number().optional(),
  note: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const affordabilityCheckSchema = z.object({
  id: z.string(),
  amount: z.number(),
  dateTime: z.string(),
  isTechnicallyAffordable: z.boolean(),
  isPracticallyDangerous: z.boolean(),
  dailyLimitBeforePurchase: z.number(),
  dailyLimitAfterPurchase: z.number(),
  minProjectedSurplusAfterPurchase: z.number(),
  firstNegativeDate: z.string().optional(),
  message: z.string(),
  createdAt: z.string(),
})

const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['essential', 'optional', 'harmful', 'other']),
  isSystem: z.boolean(),
})

const settingsSchema = z.object({
  id: z.literal('default'),
  displayName: z.string().optional(),
  locale: z.enum(['en', 'ru', 'es']).default('en'),
  theme: z.enum(['light', 'dark']).default('light'),
  calculationMode: z.enum(['simple', 'detailed']).default('simple'),
  activePlanningTargetId: z.string().optional(),
  reserveBuffer: z.number(),
  lowDailyThreshold: z.number(),
  forecastHorizonDays: z.number(),
  roundingMode: z.enum(['floor', 'nearest']),
  includeTodayAsSpendDay: z.boolean(),
  missedCheckInGraceDays: z.number(),
  missedCheckInPolicy: z.enum(['warn_only', 'ask_for_balance_correction']),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const backupPayloadSchema: z.ZodType<BackupPayload> = z
  .object({
    version: z.union([z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7), z.literal(8), z.literal(9), z.literal(10), z.literal(11)]),
    exportedAt: z.string(),
    financialCheckpoints: z.array(checkpointSchema),
    historyUndoEntries: z.array(historyUndoEntrySchema).default([]),
    checkpointOccurrenceResolutions: z.array(checkpointOccurrenceResolutionSchema).default([]),
    dailyCheckIns: z.array(dailyCheckInSchema),
    balanceCorrections: z.array(balanceCorrectionSchema),
    cashMovements: z.array(cashMovementSchema).default([]),
    optionalExpenses: z.array(optionalExpenseSchema),
    affordabilityChecks: z.array(affordabilityCheckSchema),
    categories: z.array(categorySchema),
    settings: z.array(settingsSchema),
  })
  .transform((payload) => ({
    ...payload,
    version: 11,
  }))

function getAppTables() {
  return [
    appDatabase.financialCheckpoints,
    appDatabase.historyUndoEntries,
    appDatabase.checkpointOccurrenceResolutions,
    appDatabase.dailyCheckIns,
    appDatabase.balanceCorrections,
    appDatabase.cashMovements,
    appDatabase.optionalExpenses,
    appDatabase.affordabilityChecks,
    appDatabase.categories,
    appDatabase.settings,
  ]
}

function normalizeRecurringCheckpointTemplates(checkpoints: FinancialCheckpoint[]) {
  return checkpoints.map((checkpoint) => {
    if (
      checkpoint.recurrence === 'monthly' &&
      (checkpoint.status === 'completed' || checkpoint.status === 'skipped')
    ) {
      return { ...checkpoint, status: 'planned' as const, resolvedAt: undefined }
    }

    return checkpoint
  })
}

async function clearAppTables(tables: ReturnType<typeof getAppTables>) {
  await Promise.all(tables.map((table) => table.clear()))
}

export async function exportBackup(): Promise<BackupPayload> {
  const [
    financialCheckpoints,
    historyUndoEntries,
    checkpointOccurrenceResolutions,
    dailyCheckIns,
    balanceCorrections,
    cashMovements,
    optionalExpenses,
    affordabilityChecks,
    categories,
    settings,
  ] = await Promise.all([
    repositories.financialCheckpoints.list(),
    repositories.historyUndoEntries.list(),
    repositories.checkpointOccurrenceResolutions.list(),
    repositories.dailyCheckIns.list(),
    repositories.balanceCorrections.list(),
    repositories.cashMovements.list(),
    repositories.optionalExpenses.list(),
    repositories.affordabilityChecks.list(),
    repositories.categories.list(),
    repositories.settings.list(),
  ])

  return {
    version: 11,
    exportedAt: new Date().toISOString(),
    financialCheckpoints,
    historyUndoEntries,
    checkpointOccurrenceResolutions,
    dailyCheckIns,
    balanceCorrections,
    cashMovements,
    optionalExpenses,
    affordabilityChecks,
    categories,
    settings,
  }
}

export function serializeBackup(payload: BackupPayload) {
  return JSON.stringify(payload, null, 2)
}

export function parseBackupJson(json: string): BackupPayload {
  try {
    const parsed = JSON.parse(json) as unknown
    const payload = backupPayloadSchema.parse(parsed)

    return {
      ...payload,
      financialCheckpoints: normalizeRecurringCheckpointTemplates(payload.financialCheckpoints),
      dailyCheckIns: normalizeDailyCheckIns(payload.dailyCheckIns),
      settings: payload.settings.map((settings) => ({
        ...settings,
        displayName: settings.displayName?.trim() || undefined,
      })),
    }
  } catch {
    throw new Error('Invalid backup JSON.')
  }
}

export async function exportBackupJson() {
  return serializeBackup(await exportBackup())
}

export function snapshotToBackupPayload(snapshot: AppDataSnapshot): BackupPayload {
  return {
    version: 11,
    exportedAt: new Date().toISOString(),
    financialCheckpoints: snapshot.financialCheckpoints,
    historyUndoEntries: snapshot.historyUndoEntries,
    checkpointOccurrenceResolutions: snapshot.checkpointOccurrenceResolutions,
    dailyCheckIns: snapshot.dailyCheckIns,
    balanceCorrections: snapshot.balanceCorrections,
    cashMovements: snapshot.cashMovements,
    optionalExpenses: snapshot.optionalExpenses,
    affordabilityChecks: snapshot.affordabilityChecks,
    categories: snapshot.categories,
    settings: [snapshot.settings],
  }
}

export async function resetAppData() {
  const tables = [...getAppTables(), appDatabase.guidanceProgress]

  await appDatabase.transaction('rw', tables, async () => {
    await Promise.all(tables.map((table) => table.clear()))
  })
}

export async function importBackup(payload: BackupPayload) {
  const tables = getAppTables()
  const financialCheckpoints = normalizeRecurringCheckpointTemplates(payload.financialCheckpoints)
  const dailyCheckIns = normalizeDailyCheckIns(payload.dailyCheckIns)

  await appDatabase.transaction(
    'rw',
    tables,
    async () => {
      await clearAppTables(tables)

      await Promise.all([
        appDatabase.financialCheckpoints.bulkPut(financialCheckpoints),
        appDatabase.historyUndoEntries.bulkPut(payload.historyUndoEntries),
        appDatabase.checkpointOccurrenceResolutions.bulkPut(payload.checkpointOccurrenceResolutions),
        appDatabase.dailyCheckIns.bulkPut(dailyCheckIns),
        appDatabase.balanceCorrections.bulkPut(payload.balanceCorrections),
        appDatabase.cashMovements.bulkPut(payload.cashMovements),
        appDatabase.optionalExpenses.bulkPut(payload.optionalExpenses),
        appDatabase.affordabilityChecks.bulkPut(payload.affordabilityChecks),
        appDatabase.categories.bulkPut(payload.categories),
        appDatabase.settings.bulkPut(payload.settings),
      ])
    },
  )
}

export async function importBackupJson(json: string) {
  await importBackup(parseBackupJson(json))
}
