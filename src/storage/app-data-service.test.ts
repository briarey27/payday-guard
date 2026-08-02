import { beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SETTINGS, SYSTEM_CATEGORIES } from '@/domain/constants'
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

const resetLocalAppData = vi.hoisted(() => vi.fn())
const ensureBootstrapData = vi.hoisted(() => vi.fn())
const clearBootstrapResetMarker = vi.hoisted(() => vi.fn())
const repositoryData = vi.hoisted(() => ({
  affordabilityChecks: [] as AffordabilityCheck[],
  balanceCorrections: [] as BalanceCorrection[],
  cashMovements: [] as CashMovement[],
  categories: [] as Category[],
  checkpointOccurrenceResolutions: [] as CheckpointOccurrenceResolution[],
  dailyCheckIns: [] as DailyCheckIn[],
  financialCheckpoints: [] as FinancialCheckpoint[],
  guidanceProgress: [] as GuidanceProgress[],
  historyUndoEntries: [] as HistoryUndoEntry[],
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

vi.mock('@/storage/app-database', () => ({
  appDatabase: {
    balanceCorrections: {},
    cashMovements: {},
    checkpointOccurrenceResolutions: {},
    dailyCheckIns: {},
    financialCheckpoints: {},
    historyUndoEntries: {},
    optionalExpenses: {},
    transaction: vi.fn(async (_mode: string, _tables: unknown[], work: () => Promise<unknown>) => work()),
  },
}))

vi.mock('@/storage/repositories', () => ({
  repositories: {
    affordabilityChecks: {
      list: vi.fn(async () => repositoryData.affordabilityChecks),
    },
    balanceCorrections: {
      delete: vi.fn(async (id: string) => {
        repositoryData.balanceCorrections = repositoryData.balanceCorrections.filter((item) => item.id !== id)
      }),
      list: vi.fn(async () => repositoryData.balanceCorrections),
      put: vi.fn(async (value: BalanceCorrection) => {
        repositoryData.balanceCorrections = [...repositoryData.balanceCorrections.filter((item) => item.id !== value.id), value]
        return value.id
      }),
    },
    cashMovements: {
      delete: vi.fn(async (id: string) => {
        repositoryData.cashMovements = repositoryData.cashMovements.filter((item) => item.id !== id)
      }),
      list: vi.fn(async () => repositoryData.cashMovements),
      get: vi.fn(async (id: string) => repositoryData.cashMovements.find((item) => item.id === id)),
      put: vi.fn(async (value: CashMovement) => {
        repositoryData.cashMovements = [...repositoryData.cashMovements.filter((item) => item.id !== value.id), value]
        return value.id
      }),
    },
    categories: {
      delete: vi.fn(async (id: string) => {
        repositoryData.categories = repositoryData.categories.filter((item) => item.id !== id)
      }),
      get: vi.fn(async (id: string) => repositoryData.categories.find((item) => item.id === id)),
      list: vi.fn(async () => repositoryData.categories),
      put: vi.fn(async (value: Category) => {
        repositoryData.categories = [
          ...repositoryData.categories.filter((item) => item.id !== value.id),
          value,
        ]
        return value.id
      }),
    },
    checkpointOccurrenceResolutions: {
      delete: vi.fn(async (id: string) => {
        repositoryData.checkpointOccurrenceResolutions = repositoryData.checkpointOccurrenceResolutions
          .filter((resolution) => resolution.id !== id)
      }),
      get: vi.fn(async (id: string) => repositoryData.checkpointOccurrenceResolutions.find((item) => item.id === id)),
      list: vi.fn(async () => repositoryData.checkpointOccurrenceResolutions),
      put: vi.fn(async (value: CheckpointOccurrenceResolution) => {
        repositoryData.checkpointOccurrenceResolutions = [
          ...repositoryData.checkpointOccurrenceResolutions.filter((resolution) => resolution.id !== value.id),
          value,
        ]
        return value.id
      }),
    },
    dailyCheckIns: {
      delete: vi.fn(async (id: string) => {
        repositoryData.dailyCheckIns = repositoryData.dailyCheckIns.filter((item) => item.id !== id)
      }),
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
      delete: vi.fn(async (id: string) => {
        repositoryData.financialCheckpoints = repositoryData.financialCheckpoints.filter((item) => item.id !== id)
      }),
      get: vi.fn(async (id: string) => repositoryData.financialCheckpoints.find((item) => item.id === id)),
      list: vi.fn(async () => repositoryData.financialCheckpoints),
      put: vi.fn(async (value: FinancialCheckpoint) => {
        repositoryData.financialCheckpoints = [
          ...repositoryData.financialCheckpoints.filter((item) => item.id !== value.id),
          value,
        ]
        return value.id
      }),
    },
    guidanceProgress: {
      list: vi.fn(async () => repositoryData.guidanceProgress),
      put: vi.fn(async (value: GuidanceProgress) => {
        repositoryData.guidanceProgress = [
          ...repositoryData.guidanceProgress.filter((item) => item.id !== value.id),
          value,
        ]
        return value.id
      }),
    },
    historyUndoEntries: {
      delete: vi.fn(async (id: string) => {
        repositoryData.historyUndoEntries = repositoryData.historyUndoEntries.filter((item) => item.id !== id)
      }),
      list: vi.fn(async () => repositoryData.historyUndoEntries),
      put: vi.fn(async (value: HistoryUndoEntry) => {
        repositoryData.historyUndoEntries = [...repositoryData.historyUndoEntries.filter((item) => item.id !== value.id), value]
        return value.id
      }),
    },
    optionalExpenses: {
      delete: vi.fn(async (id: string) => {
        repositoryData.optionalExpenses = repositoryData.optionalExpenses.filter((item) => item.id !== id)
      }),
      list: vi.fn(async () => repositoryData.optionalExpenses),
      put: vi.fn(async (value: OptionalExpense) => {
        repositoryData.optionalExpenses = [...repositoryData.optionalExpenses.filter((item) => item.id !== value.id), value]
        return value.id
      }),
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
  addCategoryAndRecalculate,
  addCheckpointAndRecalculate,
  ActiveFinancialEventLimitError,
  addCashMovementAndRecalculate,
  addOptionalExpenseAndRecalculate,
  deleteCategoryAndRecalculate,
  loadAppData,
  loadAppDataWithPlan,
  InsufficientFinancialProtectionError,
  recordGuidanceProgress,
  resetAppDataAndRecalculate,
  resolveCheckpointOccurrenceAndRecalculate,
  resolveGoalContributionAndRecalculate,
  saveDailyCheckInAndRecalculate,
  updateCheckpointAndRecalculate,
  undoLastHistoryActionAndRecalculate,
} from '@/storage/app-data-service'

describe('category data service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ensureBootstrapData.mockResolvedValue(undefined)
    repositoryData.affordabilityChecks = []
    repositoryData.balanceCorrections = [{
      id: 'balance-1',
      amount: 500,
      dateTime: '2026-06-07T08:00:00.000Z',
      reason: 'initial_setup',
      createdAt: '2026-06-07T08:00:00.000Z',
    }]
    repositoryData.cashMovements = []
    repositoryData.categories = [...SYSTEM_CATEGORIES]
    repositoryData.checkpointOccurrenceResolutions = []
    repositoryData.dailyCheckIns = []
    repositoryData.financialCheckpoints = []
    repositoryData.guidanceProgress = []
    repositoryData.historyUndoEntries = []
    repositoryData.optionalExpenses = []
    repositoryData.settings = DEFAULT_SETTINGS
  })

  it('adds a trimmed custom category and rejects empty or duplicate names', async () => {
    const result = await addCategoryAndRecalculate({
      name: '  Health  ',
      kind: 'other',
    }, '2026-06-07')

    expect(result.categories).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Health', kind: 'other', isSystem: false }),
    ]))
    await expect(addCategoryAndRecalculate({
      name: ' health ',
      kind: 'other',
    }, '2026-06-07')).rejects.toThrow('A category with this name already exists.')
    await expect(addCategoryAndRecalculate({
      name: '   ',
      kind: 'other',
    }, '2026-06-07')).rejects.toThrow('Category name is required.')
  })

  it('deletes only unused custom categories', async () => {
    const customCategory = {
      id: 'custom-health',
      name: 'Health',
      kind: 'other' as const,
      isSystem: false,
    }
    repositoryData.categories = [...SYSTEM_CATEGORIES, customCategory]

    await deleteCategoryAndRecalculate(customCategory.id, '2026-06-07')
    expect(repositoryData.categories).not.toContainEqual(customCategory)

    await expect(deleteCategoryAndRecalculate('other', '2026-06-07'))
      .rejects.toThrow('System categories cannot be deleted.')
  })

  it('keeps a custom category referenced by a saved expense', async () => {
    const customCategory = {
      id: 'custom-health',
      name: 'Health',
      kind: 'other' as const,
      isSystem: false,
    }
    repositoryData.categories = [...SYSTEM_CATEGORIES, customCategory]
    repositoryData.optionalExpenses = [{
      id: 'expense-1',
      amount: 12,
      date: '2026-06-07',
      dateTime: '2026-06-07T12:00:00.000Z',
      categoryId: customCategory.id,
      necessity: 'unknown',
      dailyLimitSnapshot: 20,
      createdAt: '2026-06-07T12:00:00.000Z',
      updatedAt: '2026-06-07T12:00:00.000Z',
    }]

    await expect(deleteCategoryAndRecalculate(customCategory.id, '2026-06-07'))
      .rejects.toThrow('This category is already used by saved expenses.')
    expect(repositoryData.categories).toContainEqual(customCategory)
  })
})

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
    repositoryData.cashMovements = []
    repositoryData.checkpointOccurrenceResolutions = []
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
    repositoryData.guidanceProgress = []
    repositoryData.historyUndoEntries = []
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
      repositoryData.cashMovements = []
      repositoryData.checkpointOccurrenceResolutions = []
      repositoryData.dailyCheckIns = []
      repositoryData.financialCheckpoints = []
      repositoryData.guidanceProgress = []
      repositoryData.historyUndoEntries = []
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
    expect(result.historyUndoEntries).toEqual([])
    expect(result.checkpointOccurrenceResolutions).toEqual([])
    expect(result.dailyCheckIns).toEqual([])
    expect(result.balanceCorrections).toEqual([])
    expect(result.cashMovements).toEqual([])
    expect(result.optionalExpenses).toEqual([])
    expect(result.affordabilityChecks).toEqual([])
    expect(result.categories).toEqual(SYSTEM_CATEGORIES)
    expect(result.settings.locale).toBe('en')
    expect(result.settings.theme).toBe('light')
    expect(result.settings.activePlanningTargetId).toBeUndefined()
  })

  it('records versioned guidance progress outside calculation state', async () => {
    const progress = await recordGuidanceProgress({
      campaignId: 'safe-limit-intro',
      version: 1,
      status: 'dismissed',
    })

    expect(progress).toEqual([
      expect.objectContaining({
        id: 'safe-limit-intro@1',
        campaignId: 'safe-limit-intro',
        version: 1,
        status: 'dismissed',
      }),
    ])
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

  it('persists a credit obligation and protects its monthly payment like another outflow', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-07T08:00:00.000Z'))
    repositoryData.dailyCheckIns = []
    repositoryData.financialCheckpoints = []
    repositoryData.optionalExpenses = []

    try {
      const result = await addCheckpointAndRecalculate({
        title: 'Car loan',
        kind: 'debt_payment',
        effect: 'outflow',
        amount: 100,
        dayOfMonth: 10,
        recurrence: 'monthly',
        debt: {
          productType: 'installment_loan',
          payoffAmount: 1000,
          plannedEndDate: '2027-06-30',
        },
      }, '2026-06-07')

      expect(result.financialCheckpoints[0]?.debt).toEqual({
        productType: 'installment_loan',
        payoffAmount: 1000,
        plannedEndDate: '2027-06-30',
      })
      expect(result.snapshot.forecast.find((day) => day.date === '2026-06-10')?.outflowsTotal).toBe(100)
    } finally {
      vi.useRealTimers()
    }
  })

  it('blocks a sixth active event for Free without removing existing data', async () => {
    repositoryData.financialCheckpoints = Array.from({ length: 5 }, (_, index) => ({
      id: `event-${index}`,
      title: `Event ${index}`,
      kind: 'custom',
      effect: 'outflow',
      amount: 10,
      date: `2026-06-${String(index + 10).padStart(2, '0')}`,
      recurrence: 'none',
      status: 'planned',
      createdAt: '2026-06-07T08:00:00.000Z',
      updatedAt: '2026-06-07T08:00:00.000Z',
    }))

    await expect(addCheckpointAndRecalculate({
      title: 'Sixth event',
      kind: 'custom',
      effect: 'outflow',
      amount: 10,
      date: '2026-06-20',
      recurrence: 'none',
    }, '2026-06-07')).rejects.toBeInstanceOf(ActiveFinancialEventLimitError)

    expect(repositoryData.financialCheckpoints).toHaveLength(5)
  })

  it('does not save orphaned borrowed money when its repayment would exceed the Free event limit', async () => {
    repositoryData.cashMovements = []
    repositoryData.financialCheckpoints = Array.from({ length: 5 }, (_, index) => ({
      id: `event-${index}`,
      title: `Event ${index}`,
      kind: 'custom',
      effect: 'outflow',
      amount: 10,
      date: `2026-06-${String(index + 10).padStart(2, '0')}`,
      recurrence: 'none',
      status: 'planned',
      createdAt: '2026-06-07T08:00:00.000Z',
      updatedAt: '2026-06-07T08:00:00.000Z',
    }))

    await expect(addCashMovementAndRecalculate({
      direction: 'inflow',
      amount: 250,
      dateTime: '2026-06-07T10:00:00.000Z',
      borrowing: {
        repaymentDate: '2026-06-15',
        repaymentTitle: 'Borrowing repayment',
      },
    }, '2026-06-07')).rejects.toBeInstanceOf(ActiveFinancialEventLimitError)

    expect(repositoryData.cashMovements).toEqual([])
    expect(repositoryData.financialCheckpoints).toHaveLength(5)
  })

  it('allows Full to create events beyond the Free limit', async () => {
    repositoryData.financialCheckpoints = Array.from({ length: 5 }, (_, index) => ({
      id: `event-${index}`,
      title: `Event ${index}`,
      kind: 'custom',
      effect: 'outflow',
      amount: 10,
      date: `2026-06-${String(index + 10).padStart(2, '0')}`,
      recurrence: 'none',
      status: 'planned',
      createdAt: '2026-06-07T08:00:00.000Z',
      updatedAt: '2026-06-07T08:00:00.000Z',
    }))

    await addCheckpointAndRecalculate({
      title: 'Sixth event',
      kind: 'custom',
      effect: 'outflow',
      amount: 10,
      date: '2026-06-20',
      recurrence: 'none',
    }, '2026-06-07', 'full')

    expect(repositoryData.financialCheckpoints).toHaveLength(6)
  })

  it('blocks restoring an archived event when Free is at the limit', async () => {
    repositoryData.financialCheckpoints = [
      ...Array.from({ length: 5 }, (_, index) => ({
        id: `event-${index}`,
        title: `Event ${index}`,
        kind: 'custom' as const,
        effect: 'outflow' as const,
        amount: 10,
        date: `2026-06-${String(index + 10).padStart(2, '0')}`,
        recurrence: 'none' as const,
        status: 'planned' as const,
        createdAt: '2026-06-07T08:00:00.000Z',
        updatedAt: '2026-06-07T08:00:00.000Z',
      })),
      {
        id: 'archived-event',
        title: 'Archived event',
        kind: 'custom',
        effect: 'outflow',
        amount: 10,
        date: '2026-06-21',
        recurrence: 'none',
        status: 'archived',
        createdAt: '2026-06-07T08:00:00.000Z',
        updatedAt: '2026-06-07T08:00:00.000Z',
      },
    ]

    await expect(updateCheckpointAndRecalculate({
      ...repositoryData.financialCheckpoints[5],
      status: 'planned',
    }, '2026-06-07')).rejects.toBeInstanceOf(ActiveFinancialEventLimitError)

    expect(repositoryData.financialCheckpoints[5]?.status).toBe('archived')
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

  it('stores a status for one recurring occurrence without completing the template', async () => {
    repositoryData.dailyCheckIns = []
    repositoryData.optionalExpenses = []
    repositoryData.financialCheckpoints = [{
      id: 'rent-monthly',
      title: 'Rent',
      kind: 'rent',
      effect: 'outflow',
      amount: 95_000,
      dayOfMonth: 15,
      recurrence: 'monthly',
      status: 'planned',
      createdAt: '2026-06-01T08:00:00.000Z',
      updatedAt: '2026-06-01T08:00:00.000Z',
    }]

    const result = await resolveCheckpointOccurrenceAndRecalculate({
      checkpointId: 'rent-monthly',
      occurrenceDate: '2026-06-15',
      status: 'completed',
      resolvedAt: '2026-06-07T09:00:00.000Z',
    }, '2026-06-07')

    expect(repositoryData.financialCheckpoints[0]?.status).toBe('planned')
    expect(repositoryData.checkpointOccurrenceResolutions).toEqual([
      expect.objectContaining({
        id: 'rent-monthly:2026-06-15',
        checkpointId: 'rent-monthly',
        occurrenceDate: '2026-06-15',
        status: 'completed',
      }),
    ])
    expect(result.snapshot.currentBalance).toBe(-94_500)
  })

  it('records a fixed monthly goal contribution and applies it to the balance', async () => {
    repositoryData.dailyCheckIns = []
    repositoryData.optionalExpenses = []
    repositoryData.financialCheckpoints = [{
      id: 'goal',
      title: 'Emergency fund',
      kind: 'saving_goal',
      effect: 'target_reserve',
      amount: 600,
      date: '2026-12-20',
      recurrence: 'none',
      status: 'planned',
      goal: { initialSavedAmount: 100 },
      createdAt: '2026-06-01T08:00:00.000Z',
      updatedAt: '2026-06-01T08:00:00.000Z',
    }]
    repositoryData.settings = {
      ...repositoryData.settings!,
      activePlanningTargetId: 'goal',
    }

    const result = await resolveGoalContributionAndRecalculate({
      goalId: 'goal',
      status: 'completed',
      resolvedAt: '2026-06-07T09:00:00.000Z',
    }, '2026-06-07')

    expect(result.checkpointOccurrenceResolutions).toEqual([
      expect.objectContaining({
        id: 'goal:goal:2026-06-01',
        checkpointId: 'goal',
        resolutionKind: 'goal_contribution',
        amount: 71.43,
        status: 'completed',
      }),
    ])
    expect(result.snapshot.currentBalance).toBe(428.57)
    expect(result.snapshot.activeGoalContribution).toMatchObject({
      savedAmount: 171.43,
      status: 'completed',
    })
  })

  it('completes a one-time event now and restores it through history undo', async () => {
    repositoryData.dailyCheckIns = []
    repositoryData.optionalExpenses = []

    const completed = await resolveCheckpointOccurrenceAndRecalculate({
      checkpointId: 'payday-1',
      occurrenceDate: '2026-06-10',
      status: 'completed',
      resolvedAt: '2026-06-07T09:00:00.000Z',
    }, '2026-06-07')

    expect(completed.financialCheckpoints[0]).toMatchObject({
      id: 'payday-1',
      status: 'completed',
      resolvedAt: '2026-06-07T09:00:00.000Z',
      updatedAt: '2026-06-07T09:00:00.000Z',
    })
    expect(completed.checkpointOccurrenceResolutions).toEqual([])
    expect(completed.snapshot.currentBalance).toBe(1500)
    expect(completed.historyUndoEntries[0]).toMatchObject({
      action: 'checkpoint_resolved',
      entity: 'financialCheckpoints',
      entityId: 'payday-1',
    })

    const undone = await undoLastHistoryActionAndRecalculate('2026-06-07')

    expect(undone.financialCheckpoints[0]).toMatchObject({
      id: 'payday-1',
      status: 'planned',
      updatedAt: '2026-06-07T08:00:00.000Z',
    })
    expect(undone.financialCheckpoints[0]?.resolvedAt).toBeUndefined()
    expect(undone.snapshot.currentBalance).toBe(500)
  })

  it('undoes only the latest history action and exposes the previous one', async () => {
    repositoryData.dailyCheckIns = []
    repositoryData.optionalExpenses = []
    repositoryData.financialCheckpoints = [{
      id: 'rent-monthly',
      title: 'Rent',
      kind: 'rent',
      effect: 'outflow',
      amount: 95_000,
      dayOfMonth: 15,
      recurrence: 'monthly',
      status: 'planned',
      createdAt: '2026-06-01T08:00:00.000Z',
      updatedAt: '2026-06-01T08:00:00.000Z',
    }]

    await saveDailyCheckInAndRecalculate({
      date: '2026-06-07',
      status: 'within_limit',
      dailyLimitSnapshot: 20,
      recordedAt: '2026-06-07T08:30:00.000Z',
    }, '2026-06-07')
    await resolveCheckpointOccurrenceAndRecalculate({
      checkpointId: 'rent-monthly',
      occurrenceDate: '2026-06-15',
      status: 'completed',
      resolvedAt: '2026-06-07T09:00:00.000Z',
    }, '2026-06-07')

    expect(repositoryData.historyUndoEntries).toHaveLength(2)

    const firstUndo = await undoLastHistoryActionAndRecalculate('2026-06-07')

    expect(firstUndo.checkpointOccurrenceResolutions).toEqual([])
    expect(firstUndo.dailyCheckIns).toHaveLength(1)
    expect(firstUndo.historyUndoEntries).toHaveLength(1)
    expect(firstUndo.historyUndoEntries[0]?.action).toBe('daily_check_in_saved')

    const secondUndo = await undoLastHistoryActionAndRecalculate('2026-06-07')

    expect(secondUndo.dailyCheckIns).toEqual([])
    expect(secondUndo.historyUndoEntries).toEqual([])
  })

  it('stores and undoes a one-time cash movement', async () => {
    repositoryData.cashMovements = []
    repositoryData.dailyCheckIns = []
    repositoryData.optionalExpenses = []

    const withIncome = await addCashMovementAndRecalculate({
      direction: 'inflow',
      amount: 250,
      dateTime: '2026-06-07T10:00:00.000Z',
      note: 'Refund',
    }, '2026-06-07')

    expect(withIncome.cashMovements).toEqual([
      expect.objectContaining({
        direction: 'inflow',
        amount: 250,
        note: 'Refund',
      }),
    ])
    expect(withIncome.snapshot.currentBalance).toBe(750)
    expect(withIncome.historyUndoEntries[0]).toMatchObject({
      action: 'cash_movement_saved',
      entity: 'cashMovements',
    })

    const undone = await undoLastHistoryActionAndRecalculate('2026-06-07')

    expect(undone.cashMovements).toEqual([])
    expect(undone.snapshot.currentBalance).toBe(500)
  })

  it('deducts an affordable outflow from financial protection without lowering the daily limit', async () => {
    repositoryData.balanceCorrections = [{
      id: 'balance-large',
      amount: 1_000_000,
      dateTime: '2026-06-07T09:00:00.000Z',
      reason: 'manual_correction',
      createdAt: '2026-06-07T09:00:00.000Z',
    }]
    repositoryData.cashMovements = []
    repositoryData.dailyCheckIns = []
    repositoryData.financialCheckpoints = [{
      id: 'salary',
      title: 'Salary',
      kind: 'income',
      effect: 'inflow',
      amount: 100_000,
      dayOfMonth: 15,
      recurrence: 'monthly',
      status: 'planned',
      createdAt: '2026-06-01T08:00:00.000Z',
      updatedAt: '2026-06-01T08:00:00.000Z',
    }, {
      id: 'mandatory-payment',
      title: 'Mandatory payment',
      kind: 'mandatory_payment',
      effect: 'outflow',
      amount: 50_000,
      dayOfMonth: 20,
      recurrence: 'monthly',
      status: 'planned',
      createdAt: '2026-06-01T08:00:00.000Z',
      updatedAt: '2026-06-01T08:00:00.000Z',
    }]
    repositoryData.optionalExpenses = []
    repositoryData.settings = {
      ...repositoryData.settings!,
      activePlanningTargetId: undefined,
    }
    const before = await loadAppDataWithPlan('2026-06-07')

    const result = await addCashMovementAndRecalculate({
      direction: 'outflow',
      amount: 500_000,
      dateTime: '2026-06-07T10:00:00.000Z',
      note: 'Saved purchase',
      fundingSource: 'financial_protection',
    }, '2026-06-07')

    expect(before.snapshot.minProjectedSurplus).toBeGreaterThan(500_000)
    expect(result.cashMovements[0]).toMatchObject({
      direction: 'outflow',
      amount: 500_000,
      fundingSource: 'financial_protection',
    })
    expect(result.snapshot.currentBalance).toBe(500_000)
    expect(result.snapshot.dailySafeLimit).toBe(before.snapshot.dailySafeLimit)
    expect(result.snapshot.minProjectedSurplus).toBeLessThan(before.snapshot.minProjectedSurplus)
  })

  it('rejects a financial-protection outflow above the available surplus', async () => {
    repositoryData.cashMovements = []
    repositoryData.dailyCheckIns = []
    repositoryData.optionalExpenses = []
    const before = await loadAppDataWithPlan('2026-06-07')

    await expect(addCashMovementAndRecalculate({
      direction: 'outflow',
      amount: before.snapshot.minProjectedSurplus + 1,
      dateTime: '2026-06-07T10:00:00.000Z',
      fundingSource: 'financial_protection',
    }, '2026-06-07')).rejects.toBeInstanceOf(InsufficientFinancialProtectionError)

    expect(repositoryData.cashMovements).toEqual([])
  })

  it('stores and atomically undoes borrowed money with its linked repayment', async () => {
    repositoryData.cashMovements = []
    repositoryData.dailyCheckIns = []
    repositoryData.financialCheckpoints = []
    repositoryData.optionalExpenses = []

    const withBorrowing = await addCashMovementAndRecalculate({
      direction: 'inflow',
      amount: 250,
      dateTime: '2026-06-07T10:00:00.000Z',
      note: 'From a friend',
      borrowing: {
        repaymentDate: '2026-06-15',
        repaymentTitle: 'Borrowing repayment',
      },
    }, '2026-06-07')

    const movement = withBorrowing.cashMovements[0]
    const repayment = withBorrowing.financialCheckpoints[0]

    expect(movement).toMatchObject({
      direction: 'inflow',
      amount: 250,
      note: 'From a friend',
      borrowingRepaymentCheckpointId: repayment?.id,
    })
    expect(repayment).toMatchObject({
      title: 'Borrowing repayment',
      kind: 'mandatory_payment',
      effect: 'outflow',
      amount: 250,
      date: '2026-06-15',
      recurrence: 'none',
      status: 'planned',
      linkedCashMovementId: movement?.id,
    })
    expect(withBorrowing.snapshot.currentBalance).toBe(750)
    expect(withBorrowing.snapshot.forecast.find((day) => day.date === '2026-06-15')).toMatchObject({
      outflowsTotal: 250,
      checkpointIds: [repayment?.id],
    })

    const undone = await undoLastHistoryActionAndRecalculate('2026-06-07')

    expect(undone.cashMovements).toEqual([])
    expect(undone.financialCheckpoints).toEqual([])
    expect(undone.snapshot.currentBalance).toBe(500)
  })

  it('completes a borrowing repayment early through the normal event action', async () => {
    repositoryData.cashMovements = []
    repositoryData.dailyCheckIns = []
    repositoryData.financialCheckpoints = []
    repositoryData.optionalExpenses = []

    const withBorrowing = await addCashMovementAndRecalculate({
      direction: 'inflow',
      amount: 250,
      dateTime: '2026-06-07T10:00:00.000Z',
      borrowing: {
        repaymentDate: '2026-06-15',
        repaymentTitle: 'Borrowing repayment',
      },
    }, '2026-06-07')
    const repayment = withBorrowing.financialCheckpoints[0]!

    const completed = await resolveCheckpointOccurrenceAndRecalculate({
      checkpointId: repayment.id,
      occurrenceDate: '2026-06-15',
      status: 'completed',
      resolvedAt: '2026-06-08T10:00:00.000Z',
    }, '2026-06-08')

    expect(completed.financialCheckpoints[0]).toMatchObject({
      id: repayment.id,
      status: 'completed',
      resolvedAt: '2026-06-08T10:00:00.000Z',
    })
    expect(completed.snapshot.currentBalance).toBe(500)
    expect(completed.snapshot.forecast.find((day) => day.date === '2026-06-15')?.outflowsTotal).toBe(0)
  })

  it('stores a detailed daily expense and makes it the latest undo action', async () => {
    repositoryData.optionalExpenses = []
    repositoryData.dailyCheckIns = []
    repositoryData.settings = {
      ...repositoryData.settings!,
      calculationMode: 'detailed',
    }

    const result = await addOptionalExpenseAndRecalculate({
      amount: 12.5,
      date: '2026-06-07',
      dateTime: '2026-06-07T10:00:00.000Z',
      categoryId: 'groceries',
      necessity: 'essential',
      dailyLimitSnapshot: 20,
    }, '2026-06-07')

    expect(result.optionalExpenses[0]).toMatchObject({
      amount: 12.5,
      date: '2026-06-07',
      categoryId: 'groceries',
      dailyLimitSnapshot: 20,
    })
    expect(result.snapshot.dailySafeToSpend).toBe(7.5)
    expect(result.historyUndoEntries[0]).toMatchObject({
      action: 'optional_expense_saved',
      entity: 'optionalExpenses',
    })
  })

  it('rejects non-positive exact expenses', async () => {
    await expect(addOptionalExpenseAndRecalculate({ amount: 0 }, '2026-06-07'))
      .rejects.toThrow('Expense amount must be greater than zero.')
  })

  it('keeps only the five latest undo entries', async () => {
    repositoryData.dailyCheckIns = []
    repositoryData.optionalExpenses = []

    for (let index = 0; index < 6; index += 1) {
      await saveDailyCheckInAndRecalculate({
        date: '2026-06-07',
        status: 'over_limit',
        dailyLimitSnapshot: 20,
        deltaAmount: index,
        recordedAt: `2026-06-07T09:00:0${index}.000Z`,
      }, '2026-06-07')
    }

    expect(repositoryData.historyUndoEntries).toHaveLength(5)
  })
})
