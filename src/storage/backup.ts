import { z } from 'zod'

import type {
  AffordabilityCheck,
  BalanceCorrection,
  Category,
  DailyCheckIn,
  FinancialCheckpoint,
  OptionalExpense,
  Settings,
} from '@/domain/types'
import { normalizeDailyCheckIns } from '@/domain/daily-check-ins'
import { appDatabase } from '@/storage/app-database'
import type { AppDataSnapshot } from '@/storage/contracts'
import { repositories } from '@/storage/repositories'

export interface BackupPayload {
  version: 4
  exportedAt: string
  financialCheckpoints: FinancialCheckpoint[]
  dailyCheckIns: DailyCheckIn[]
  balanceCorrections: BalanceCorrection[]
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
  dateTime: z.string(),
  categoryId: z.string().optional(),
  necessity: z.enum(['essential', 'optional', 'harmful', 'unknown']),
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
  locale: z.enum(['en', 'ru', 'es']).default('en'),
  theme: z.enum(['light', 'dark']).default('light'),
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
    version: z.union([z.literal(3), z.literal(4)]),
    exportedAt: z.string(),
    financialCheckpoints: z.array(checkpointSchema),
    dailyCheckIns: z.array(dailyCheckInSchema),
    balanceCorrections: z.array(balanceCorrectionSchema),
    optionalExpenses: z.array(optionalExpenseSchema),
    affordabilityChecks: z.array(affordabilityCheckSchema),
    categories: z.array(categorySchema),
    settings: z.array(settingsSchema),
  })
  .transform((payload) => ({
    ...payload,
    version: 4,
  }))

function getAppTables() {
  return [
    appDatabase.financialCheckpoints,
    appDatabase.dailyCheckIns,
    appDatabase.balanceCorrections,
    appDatabase.optionalExpenses,
    appDatabase.affordabilityChecks,
    appDatabase.categories,
    appDatabase.settings,
  ]
}

async function clearAppTables(tables: ReturnType<typeof getAppTables>) {
  await Promise.all(tables.map((table) => table.clear()))
}

export async function exportBackup(): Promise<BackupPayload> {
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
    repositories.settings.list(),
  ])

  return {
    version: 4,
    exportedAt: new Date().toISOString(),
    financialCheckpoints,
    dailyCheckIns,
    balanceCorrections,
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
      dailyCheckIns: normalizeDailyCheckIns(payload.dailyCheckIns),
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
    version: 4,
    exportedAt: new Date().toISOString(),
    financialCheckpoints: snapshot.financialCheckpoints,
    dailyCheckIns: snapshot.dailyCheckIns,
    balanceCorrections: snapshot.balanceCorrections,
    optionalExpenses: snapshot.optionalExpenses,
    affordabilityChecks: snapshot.affordabilityChecks,
    categories: snapshot.categories,
    settings: [snapshot.settings],
  }
}

export async function resetAppData() {
  const tables = getAppTables()

  await appDatabase.transaction('rw', tables, async () => {
    await clearAppTables(tables)
  })
}

export async function importBackup(payload: BackupPayload) {
  const tables = getAppTables()
  const dailyCheckIns = normalizeDailyCheckIns(payload.dailyCheckIns)

  await appDatabase.transaction(
    'rw',
    tables,
    async () => {
      await clearAppTables(tables)

      await Promise.all([
        appDatabase.financialCheckpoints.bulkPut(payload.financialCheckpoints),
        appDatabase.dailyCheckIns.bulkPut(dailyCheckIns),
        appDatabase.balanceCorrections.bulkPut(payload.balanceCorrections),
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
