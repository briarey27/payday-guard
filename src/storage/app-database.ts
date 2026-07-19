import Dexie, { type EntityTable } from 'dexie'

import type {
  AffordabilityCheck,
  BalanceCorrection,
  CashMovement,
  Category,
  CheckpointOccurrenceResolution,
  DailyCheckIn,
  FinancialCheckpoint,
  GuidanceProgress,
  HistoryUndoEntry,
  OptionalExpense,
  Settings,
} from '@/domain/types'
import { normalizeDailyCheckIns } from '@/domain/daily-check-ins'
import {
  guidanceProgressId,
  SAFE_LIMIT_CAMPAIGN_ID,
  SAFE_LIMIT_CAMPAIGN_VERSION,
  SETUP_COMPLETED_MILESTONE_ID,
  SETUP_COMPLETED_MILESTONE_VERSION,
  WELCOME_CAMPAIGN_ID,
  WELCOME_CAMPAIGN_VERSION,
} from '@/shared/guidance'
import { createId } from '@/shared/lib/id'

export class PaydayGuardDatabase extends Dexie {
  financialCheckpoints!: EntityTable<FinancialCheckpoint, 'id'>
  guidanceProgress!: EntityTable<GuidanceProgress, 'id'>
  historyUndoEntries!: EntityTable<HistoryUndoEntry, 'id'>
  checkpointOccurrenceResolutions!: EntityTable<CheckpointOccurrenceResolution, 'id'>
  dailyCheckIns!: EntityTable<DailyCheckIn, 'id'>
  balanceCorrections!: EntityTable<BalanceCorrection, 'id'>
  cashMovements!: EntityTable<CashMovement, 'id'>
  optionalExpenses!: EntityTable<OptionalExpense, 'id'>
  affordabilityChecks!: EntityTable<AffordabilityCheck, 'id'>
  categories!: EntityTable<Category, 'id'>
  settings!: EntityTable<Settings, 'id'>

  constructor() {
    super('payday-guard')

    this.version(1).stores({
      incomes: 'id, date, status',
      obligations: 'id, dueDate',
      expenses: 'id, date, categoryId',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })

    this.version(2).stores({
      incomes: 'id, date, status, dayOfMonth',
      obligations: 'id, dueDate, dayOfMonth, type',
      expenses: 'id, date, categoryId',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })

    this.version(3).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })

    this.version(4).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })

    this.version(5).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    }).upgrade(async (transaction) => {
      const table = transaction.table<DailyCheckIn, string>('dailyCheckIns')
      const checkIns = await table.toArray()

      if (checkIns.length === 0) {
        return
      }

      await table.clear()
      await table.bulkPut(normalizeDailyCheckIns(checkIns))
    })

    this.version(6).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      checkpointOccurrenceResolutions: 'id, checkpointId, occurrenceDate, status',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    }).upgrade((transaction) => {
      return transaction
        .table<FinancialCheckpoint, string>('financialCheckpoints')
        .toCollection()
        .modify((checkpoint) => {
          if (
            checkpoint.recurrence === 'monthly' &&
            (checkpoint.status === 'completed' || checkpoint.status === 'skipped')
          ) {
            checkpoint.status = 'planned'
            checkpoint.updatedAt = new Date().toISOString()
          }
        })
    })

    this.version(7).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      checkpointOccurrenceResolutions: 'id, checkpointId, occurrenceDate, status',
      historyUndoEntries: 'id, sequence, createdAt, action, entity',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    }).upgrade(async (transaction) => {
      const [corrections, checkIns, expenses, resolutions] = await Promise.all([
        transaction.table<BalanceCorrection, string>('balanceCorrections').toArray(),
        transaction.table<DailyCheckIn, string>('dailyCheckIns').toArray(),
        transaction.table<OptionalExpense, string>('optionalExpenses').toArray(),
        transaction.table<CheckpointOccurrenceResolution, string>('checkpointOccurrenceResolutions').toArray(),
      ])
      const candidates: Array<Omit<HistoryUndoEntry, 'id' | 'sequence'>> = [
        ...corrections.map((item) => ({
          action: 'balance_correction_saved' as const,
          entity: 'balanceCorrections' as const,
          entityId: item.id,
          createdAt: item.createdAt,
        })),
        ...checkIns.map((item) => ({
          action: 'daily_check_in_saved' as const,
          entity: 'dailyCheckIns' as const,
          entityId: item.id,
          createdAt: item.updatedAt,
        })),
        ...expenses.map((item) => ({
          action: 'optional_expense_saved' as const,
          entity: 'optionalExpenses' as const,
          entityId: item.id,
          createdAt: item.updatedAt,
        })),
        ...resolutions.map((item) => ({
          action: 'checkpoint_occurrence_resolved' as const,
          entity: 'checkpointOccurrenceResolutions' as const,
          entityId: item.id,
          createdAt: item.resolvedAt,
        })),
      ]
      const latest = candidates
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .slice(0, 5)
        .map((entry, index) => ({
          ...entry,
          id: createId(),
          sequence: Date.now() - index,
        }))

      await transaction.table<HistoryUndoEntry, string>('historyUndoEntries').bulkPut(latest)
    })

    this.version(8).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      checkpointOccurrenceResolutions: 'id, checkpointId, occurrenceDate, status',
      historyUndoEntries: 'id, sequence, createdAt, action, entity',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    }).upgrade(async (transaction) => {
      const undoTable = transaction.table<HistoryUndoEntry, string>('historyUndoEntries')

      if (await undoTable.count() > 0) {
        return
      }

      const [corrections, checkIns, expenses, resolutions] = await Promise.all([
        transaction.table<BalanceCorrection, string>('balanceCorrections').toArray(),
        transaction.table<DailyCheckIn, string>('dailyCheckIns').toArray(),
        transaction.table<OptionalExpense, string>('optionalExpenses').toArray(),
        transaction.table<CheckpointOccurrenceResolution, string>('checkpointOccurrenceResolutions').toArray(),
      ])
      const candidates: Array<Omit<HistoryUndoEntry, 'id' | 'sequence'>> = [
        ...corrections.map((item) => ({
          action: 'balance_correction_saved' as const,
          entity: 'balanceCorrections' as const,
          entityId: item.id,
          createdAt: item.createdAt,
        })),
        ...checkIns.map((item) => ({
          action: 'daily_check_in_saved' as const,
          entity: 'dailyCheckIns' as const,
          entityId: item.id,
          createdAt: item.updatedAt,
        })),
        ...expenses.map((item) => ({
          action: 'optional_expense_saved' as const,
          entity: 'optionalExpenses' as const,
          entityId: item.id,
          createdAt: item.updatedAt,
        })),
        ...resolutions.map((item) => ({
          action: 'checkpoint_occurrence_resolved' as const,
          entity: 'checkpointOccurrenceResolutions' as const,
          entityId: item.id,
          createdAt: item.resolvedAt,
        })),
      ]
      const latest = candidates
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .slice(0, 5)
        .map((entry, index) => ({
          ...entry,
          id: createId(),
          sequence: Date.now() - index,
        }))

      await undoTable.bulkPut(latest)
    })

    this.version(9).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      checkpointOccurrenceResolutions: 'id, checkpointId, occurrenceDate, status',
      historyUndoEntries: 'id, sequence, createdAt, action, entity',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      cashMovements: 'id, dateTime, direction',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    })

    this.version(10).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      checkpointOccurrenceResolutions: 'id, checkpointId, occurrenceDate, status',
      historyUndoEntries: 'id, sequence, createdAt, action, entity',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      cashMovements: 'id, dateTime, direction',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
    }).upgrade((transaction) => {
      return transaction.table<Settings, string>('settings').toCollection().modify((settings) => {
        settings.displayName = settings.displayName?.trim() || undefined
        settings.calculationMode = 'simple'
      })
    })

    this.version(11).stores({
      financialCheckpoints: 'id, date, dayOfMonth, effect, status',
      checkpointOccurrenceResolutions: 'id, checkpointId, occurrenceDate, status',
      historyUndoEntries: 'id, sequence, createdAt, action, entity',
      dailyCheckIns: 'id, date, recordedAt',
      balanceCorrections: 'id, dateTime, reason',
      cashMovements: 'id, dateTime, direction',
      optionalExpenses: 'id, dateTime, categoryId, necessity',
      affordabilityChecks: 'id, dateTime',
      categories: 'id, kind, isSystem',
      settings: 'id',
      guidanceProgress: 'id, campaignId, status, updatedAt',
    }).upgrade(async (transaction) => {
      const existingUser = await transaction
        .table<BalanceCorrection, string>('balanceCorrections')
        .count() > 0

      if (!existingUser) {
        return
      }

      const timestamp = new Date().toISOString()
      await transaction.table<GuidanceProgress, string>('guidanceProgress').bulkPut([
        {
          id: guidanceProgressId(WELCOME_CAMPAIGN_ID, WELCOME_CAMPAIGN_VERSION),
          campaignId: WELCOME_CAMPAIGN_ID,
          version: WELCOME_CAMPAIGN_VERSION,
          status: 'completed',
          shownAt: timestamp,
          updatedAt: timestamp,
        },
        {
          id: guidanceProgressId(SAFE_LIMIT_CAMPAIGN_ID, SAFE_LIMIT_CAMPAIGN_VERSION),
          campaignId: SAFE_LIMIT_CAMPAIGN_ID,
          version: SAFE_LIMIT_CAMPAIGN_VERSION,
          status: 'dismissed',
          shownAt: timestamp,
          updatedAt: timestamp,
        },
        {
          id: guidanceProgressId(SETUP_COMPLETED_MILESTONE_ID, SETUP_COMPLETED_MILESTONE_VERSION),
          campaignId: SETUP_COMPLETED_MILESTONE_ID,
          version: SETUP_COMPLETED_MILESTONE_VERSION,
          status: 'completed',
          shownAt: timestamp,
          updatedAt: timestamp,
        },
      ])
    })
  }
}

export const appDatabase = new PaydayGuardDatabase()
