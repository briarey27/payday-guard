import { beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SETTINGS, SYSTEM_CATEGORIES } from '@/domain/constants'
import type {
  AffordabilityCheck,
  BalanceCorrection,
  Category,
  DailyCheckIn,
  FinancialCheckpoint,
  OptionalExpense,
  Settings,
} from '@/domain/types'

const resetLocalAppData = vi.hoisted(() => vi.fn())
const ensureBootstrapData = vi.hoisted(() => vi.fn())
const clearBootstrapResetMarker = vi.hoisted(() => vi.fn())
const repositoryData = vi.hoisted(() => ({
  affordabilityChecks: [] as AffordabilityCheck[],
  balanceCorrections: [] as BalanceCorrection[],
  categories: [] as Category[],
  dailyCheckIns: [] as DailyCheckIn[],
  financialCheckpoints: [] as FinancialCheckpoint[],
  optionalExpenses: [] as OptionalExpense[],
  settings: undefined as Settings | undefined,
}))

vi.mock('@/storage/backup', () => ({
  exportBackupJson: vi.fn(),
  importBackupJson: vi.fn(),
  resetAppData: resetLocalAppData,
}))

vi.mock('@/storage/bootstrap', () => ({
  clearBootstrapResetMarker,
  ensureBootstrapData,
}))

vi.mock('@/storage/repositories', () => ({
  repositories: {
    affordabilityChecks: {
      list: vi.fn(async () => repositoryData.affordabilityChecks),
    },
    balanceCorrections: {
      list: vi.fn(async () => repositoryData.balanceCorrections),
    },
    categories: {
      list: vi.fn(async () => repositoryData.categories),
    },
    dailyCheckIns: {
      get: vi.fn(async (id: string) => repositoryData.dailyCheckIns.find((checkIn) => checkIn.id === id)),
      list: vi.fn(async () => repositoryData.dailyCheckIns),
      put: vi.fn(async (value: DailyCheckIn) => {
        repositoryData.dailyCheckIns = [
          ...repositoryData.dailyCheckIns.filter((checkIn) => checkIn.id !== value.id),
          value,
        ]
        return value.id
      }),
    },
    financialCheckpoints: {
      list: vi.fn(async () => repositoryData.financialCheckpoints),
    },
    optionalExpenses: {
      list: vi.fn(async () => repositoryData.optionalExpenses),
    },
    settings: {
      get: vi.fn(async () => repositoryData.settings),
      put: vi.fn(async (value: Settings) => {
        repositoryData.settings = value
        return value.id
      }),
    },
  },
}))

import {
  loadAppData,
  resetAppDataAndRecalculate,
  saveDailyCheckInAndRecalculate,
} from '@/storage/app-data-service'

describe('app data reset service', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    repositoryData.affordabilityChecks = [{
      id: 'check-1',
      amount: 12,
      dateTime: '2026-06-07T08:00:00.000Z',
      isTechnicallyAffordable: true,
      isPracticallyDangerous: false,
      dailyLimitBeforePurchase: 20,
      dailyLimitAfterPurchase: 8,
      minProjectedSurplusAfterPurchase: 8,
      message: 'ok',
      createdAt: '2026-06-07T08:00:00.000Z',
    }]
    repositoryData.balanceCorrections = [{
      id: 'balance-1',
      amount: 500,
      dateTime: '2026-06-07T08:00:00.000Z',
      reason: 'manual_correction',
      createdAt: '2026-06-07T08:00:00.000Z',
    }]
    repositoryData.categories = [
      ...SYSTEM_CATEGORIES,
      { id: 'custom-food', name: 'Custom food', kind: 'optional', isSystem: false },
    ]
    repositoryData.dailyCheckIns = [{
      id: 'checkin-1',
      date: '2026-06-07',
      recordedAt: '2026-06-07T20:00:00.000Z',
      status: 'within_limit',
      dailyLimitSnapshot: 20,
      estimatedSpendAmount: 20,
      createdAt: '2026-06-07T20:00:00.000Z',
      updatedAt: '2026-06-07T20:00:00.000Z',
    }]
    repositoryData.financialCheckpoints = [{
      id: 'payday-1',
      title: 'Payday',
      kind: 'income',
      effect: 'inflow',
      amount: 1000,
      date: '2026-06-10',
      recurrence: 'none',
      status: 'planned',
      createdAt: '2026-06-07T08:00:00.000Z',
      updatedAt: '2026-06-07T08:00:00.000Z',
    }]
    repositoryData.optionalExpenses = [{
      id: 'expense-1',
      amount: 12,
      dateTime: '2026-06-07T12:00:00.000Z',
      categoryId: 'custom-food',
      necessity: 'optional',
      createdAt: '2026-06-07T12:00:00.000Z',
      updatedAt: '2026-06-07T12:00:00.000Z',
    }]
    repositoryData.settings = {
      ...DEFAULT_SETTINGS,
      locale: 'ru',
      theme: 'dark',
      activePlanningTargetId: 'payday-1',
      createdAt: '2026-06-07T08:00:00.000Z',
      updatedAt: '2026-06-07T08:00:00.000Z',
    }

    resetLocalAppData.mockImplementation(async () => {
      repositoryData.affordabilityChecks = []
      repositoryData.balanceCorrections = []
      repositoryData.categories = []
      repositoryData.dailyCheckIns = []
      repositoryData.financialCheckpoints = []
      repositoryData.optionalExpenses = []
      repositoryData.settings = undefined
    })
    ensureBootstrapData.mockImplementation(async () => {
      if (!repositoryData.settings) {
        repositoryData.settings = {
          ...DEFAULT_SETTINGS,
          locale: 'en',
          createdAt: '2026-06-07T09:00:00.000Z',
          updatedAt: '2026-06-07T09:00:00.000Z',
        }
      }

      if (repositoryData.categories.length === 0) {
        repositoryData.categories = SYSTEM_CATEGORIES
      }
    })
  })

  it('clears all user data and reloads the bootstrapped empty app state', async () => {
    const result = await resetAppDataAndRecalculate('2026-06-07')

    expect(resetLocalAppData).toHaveBeenCalledOnce()
    expect(clearBootstrapResetMarker).toHaveBeenCalledOnce()
    expect(clearBootstrapResetMarker.mock.invocationCallOrder[0]).toBeLessThan(
      resetLocalAppData.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    )
    expect(resetLocalAppData.mock.invocationCallOrder[0]).toBeLessThan(
      ensureBootstrapData.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    )
    expect(result.financialCheckpoints).toEqual([])
    expect(result.dailyCheckIns).toEqual([])
    expect(result.balanceCorrections).toEqual([])
    expect(result.optionalExpenses).toEqual([])
    expect(result.affordabilityChecks).toEqual([])
    expect(result.categories).toEqual(SYSTEM_CATEGORIES)
    expect(result.settings.locale).toBe('en')
    expect(result.settings.theme).toBe('light')
    expect(result.settings.activePlanningTargetId).toBeUndefined()
  })

  it('does not auto-select a planned outflow as the first-run planning target', async () => {
    repositoryData.settings = {
      ...DEFAULT_SETTINGS,
      activePlanningTargetId: undefined,
      createdAt: '2026-06-07T08:00:00.000Z',
      updatedAt: '2026-06-07T08:00:00.000Z',
    }
    repositoryData.financialCheckpoints = [{
      id: 'rent-1',
      title: 'Rent',
      kind: 'rent',
      effect: 'outflow',
      amount: 500,
      date: '2026-06-10',
      recurrence: 'none',
      status: 'planned',
      createdAt: '2026-06-07T08:00:00.000Z',
      updatedAt: '2026-06-07T08:00:00.000Z',
    }]

    const result = await loadAppData('2026-06-07')

    expect(result.settings.activePlanningTargetId).toBeUndefined()
    expect(repositoryData.settings.activePlanningTargetId).toBeUndefined()
  })

  it('replaces the daily check-in while preserving the original limit snapshot', async () => {
    repositoryData.dailyCheckIns = []

    await saveDailyCheckInAndRecalculate({
      date: '2026-06-07',
      status: 'over_limit',
      dailyLimitSnapshot: 20,
      deltaAmount: 5,
      recordedAt: '2026-06-07T20:00:00.000Z',
    }, '2026-06-07')
    await saveDailyCheckInAndRecalculate({
      date: '2026-06-07',
      status: 'over_limit',
      dailyLimitSnapshot: 15,
      deltaAmount: 10,
      recordedAt: '2026-06-07T21:00:00.000Z',
    }, '2026-06-07')

    expect(repositoryData.dailyCheckIns).toHaveLength(1)
    expect(repositoryData.dailyCheckIns[0]).toMatchObject({
      id: 'daily-check-in:2026-06-07',
      dailyLimitSnapshot: 20,
      deltaAmount: 10,
      estimatedSpendAmount: 30,
    })
  })

  it('keeps one record when two check-in saves run concurrently', async () => {
    repositoryData.dailyCheckIns = []

    await Promise.all([
      saveDailyCheckInAndRecalculate({
        date: '2026-06-07',
        status: 'within_limit',
        dailyLimitSnapshot: 20,
        recordedAt: '2026-06-07T20:00:00.000Z',
      }, '2026-06-07'),
      saveDailyCheckInAndRecalculate({
        date: '2026-06-07',
        status: 'over_limit',
        dailyLimitSnapshot: 20,
        deltaAmount: 5,
        recordedAt: '2026-06-07T20:00:01.000Z',
      }, '2026-06-07'),
    ])

    expect(repositoryData.dailyCheckIns).toHaveLength(1)
    expect(repositoryData.dailyCheckIns[0]?.id).toBe('daily-check-in:2026-06-07')
  })
})
