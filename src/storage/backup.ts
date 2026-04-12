import { z } from 'zod'

import type {
  Category,
  Expense,
  IncomeEvent,
  Obligation,
  Settings,
} from '@/domain/types'
import { appDatabase } from '@/storage/app-database'
import type { AppDataSnapshot } from '@/storage/contracts'
import { repositories } from '@/storage/repositories'

export interface BackupPayload {
  version: 2
  exportedAt: string
  categories: Category[]
  expenses: Expense[]
  incomes: IncomeEvent[]
  obligations: Obligation[]
  settings: Settings[]
}

const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['essential', 'optional', 'harmful', 'other']),
  isSystem: z.boolean(),
})

const expenseSchema = z.object({
  id: z.string(),
  amount: z.number(),
  date: z.string(),
  categoryId: z.string(),
  note: z.string().optional(),
  necessity: z.enum(['essential', 'optional', 'harmful']),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const incomeSchema = z.object({
  id: z.string(),
  title: z.string(),
  amount: z.number(),
  date: z.string().optional(),
  dayOfMonth: z.number().int().min(1).max(31).optional(),
  status: z.enum(['planned', 'received']),
  recurrence: z.enum(['none', 'monthly', 'semi-monthly', 'custom']),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const obligationSchema = z.object({
  id: z.string(),
  title: z.string(),
  amount: z.number(),
  dueDate: z.string().optional(),
  dayOfMonth: z.number().int().min(1).max(31).optional(),
  type: z.enum(['loan', 'credit_card', 'friend_debt', 'rent', 'utilities', 'other']),
  priority: z.enum(['critical', 'high', 'normal']),
  recurrence: z.enum(['none', 'monthly', 'custom']),
  interestRate: z.number().optional(),
  remainingBalance: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const settingsSchema = z.object({
  id: z.literal('default'),
  locale: z.enum(['en', 'ru', 'es']).default('en'),
  theme: z.enum(['light', 'dark']).default('light'),
  currency: z.string(),
  balanceAnchorAmount: z.number().optional(),
  balanceAnchorUpdatedAt: z.string().optional(),
  roundingMode: z.enum(['floor', 'nearest']),
  reserveBuffer: z.number(),
  forecastHorizonDays: z.number(),
  includeTodayInDivision: z.boolean(),
  lowDailyThreshold: z.number(),
})

const backupPayloadSchema: z.ZodType<BackupPayload> = z.object({
  version: z.literal(2),
  exportedAt: z.string(),
  categories: z.array(categorySchema),
  expenses: z.array(expenseSchema),
  incomes: z.array(incomeSchema),
  obligations: z.array(obligationSchema),
  settings: z.array(settingsSchema),
})

export async function exportBackup(): Promise<BackupPayload> {
  const [categories, expenses, incomes, obligations, settings] = await Promise.all([
    repositories.categories.list(),
    repositories.expenses.list(),
    repositories.incomes.list(),
    repositories.obligations.list(),
    repositories.settings.list(),
  ])

  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    categories,
    expenses,
    incomes,
    obligations,
    settings,
  }
}

export function serializeBackup(payload: BackupPayload) {
  return JSON.stringify(payload, null, 2)
}

export function parseBackupJson(json: string): BackupPayload {
  const parsed = JSON.parse(json) as unknown
  return backupPayloadSchema.parse(parsed)
}

export async function exportBackupJson() {
  return serializeBackup(await exportBackup())
}

export function snapshotToBackupPayload(snapshot: AppDataSnapshot): BackupPayload {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    categories: snapshot.categories,
    expenses: snapshot.expenses,
    incomes: snapshot.incomes,
    obligations: snapshot.obligations,
    settings: [snapshot.settings],
  }
}

export async function importBackup(payload: BackupPayload) {
  await appDatabase.transaction(
    'rw',
    [
      appDatabase.categories,
      appDatabase.expenses,
      appDatabase.incomes,
      appDatabase.obligations,
      appDatabase.settings,
    ],
    async () => {
      await Promise.all([
        appDatabase.categories.clear(),
        appDatabase.expenses.clear(),
        appDatabase.incomes.clear(),
        appDatabase.obligations.clear(),
        appDatabase.settings.clear(),
      ])

      await Promise.all([
        appDatabase.categories.bulkPut(payload.categories),
        appDatabase.expenses.bulkPut(payload.expenses),
        appDatabase.incomes.bulkPut(payload.incomes),
        appDatabase.obligations.bulkPut(payload.obligations),
        appDatabase.settings.bulkPut(payload.settings),
      ])
    },
  )
}

export async function importBackupJson(json: string) {
  await importBackup(parseBackupJson(json))
}
