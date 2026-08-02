import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import type { CheckpointOccurrenceResolution, FinancialCheckpoint } from '@/domain/types'
import { HistoryPanel } from '@/features/history/HistoryPanel'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const rent: FinancialCheckpoint = {
  id: 'rent-monthly',
  title: 'Rent',
  kind: 'rent',
  effect: 'outflow',
  amount: 95_000,
  dayOfMonth: 15,
  recurrence: 'monthly',
  status: 'planned',
  createdAt: '2026-06-01T00:00:00.000Z',
  updatedAt: '2026-06-01T00:00:00.000Z',
}

const resolution: CheckpointOccurrenceResolution = {
  id: 'rent-monthly:2026-07-15',
  checkpointId: rent.id,
  occurrenceDate: '2026-07-15',
  status: 'completed',
  resolvedAt: '2026-07-12T10:00:00.000Z',
}

const completedBonus: FinancialCheckpoint = {
  id: 'bonus-once',
  title: 'Bonus',
  kind: 'income',
  effect: 'inflow',
  amount: 25_000,
  date: '2026-07-14',
  recurrence: 'none',
  status: 'completed',
  resolvedAt: '2026-07-12T11:00:00.000Z',
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-12T11:00:00.000Z',
}

const balanceCorrections = [{
  id: 'balance',
  amount: 100_000,
  dateTime: '2026-07-12T09:00:00.000Z',
  reason: 'manual_correction' as const,
  createdAt: '2026-07-12T09:00:00.000Z',
}]

const undoLastHistoryAction = vi.fn()

const store: AppStore = {
  actionErrorMessage: null,
  addBalanceCorrection: vi.fn(),
  addCashMovement: vi.fn(),
  addCategory: vi.fn(),
  addCheckpoint: vi.fn(),
  addOptionalExpense: vi.fn(),
  affordabilityChecks: [],
  affordabilityResult: null,
  balanceCorrections,
  cashMovements: [],
  categories: [],
  checkpointOccurrenceResolutions: [resolution],
  clearAffordabilityResult: vi.fn(),
  dailyCheckIns: [],
  deleteCategory: vi.fn(),
  deleteCheckpoint: vi.fn(),
  errorMessage: null,
  exportBackupJson: vi.fn(),
  exportCsv: vi.fn(),
  financialCheckpoints: [rent],
  guidanceProgress: [],
  historyUndoEntries: [{
    id: 'undo-payment',
    action: 'checkpoint_occurrence_resolved',
    entity: 'checkpointOccurrenceResolutions',
    entityId: resolution.id,
    sequence: 1,
    createdAt: resolution.resolvedAt,
  }, {
    id: 'undo-balance',
    action: 'balance_correction_saved',
    entity: 'balanceCorrections',
    entityId: 'balance',
    sequence: 0,
    createdAt: '2026-07-12T09:00:00.000Z',
  }],
  importBackupJson: vi.fn(),
  initialize: vi.fn(),
  isCheckingAffordability: false,
  isSaving: false,
  optionalExpenses: [],
  refresh: vi.fn(),
  recordGuidanceProgress: vi.fn(),
  resetAppData: vi.fn(),
  resolveCheckpointOccurrence: vi.fn(),
  resolveGoalContribution: vi.fn(),
  saveDailyCheckIn: vi.fn(),
  settings: DEFAULT_SETTINGS,
  simulatePurchase: vi.fn(),
  snapshot: null,
  status: 'ready',
  updateCategory: vi.fn(),
  updateCheckpoint: vi.fn(),
  updateSettings: vi.fn(),
  undoLastHistoryAction,
}

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

describe('HistoryPanel', () => {
  it('shows recurring completion details and preserves strict LIFO undo', async () => {
    const user = userEvent.setup()
    undoLastHistoryAction.mockResolvedValue(undefined)

    render(
      <LocaleProvider locale="en">
        <HistoryPanel />
      </LocaleProvider>,
    )

    expect(screen.getByText('Jul 12, 2026 · Rent · due Jul 15, 2026 · completed · 95,000')).toBeInTheDocument()
    expect(screen.getByText('Jul 12, 2026 · Balance update · 100,000')).toBeInTheDocument()
    const latestUndo = screen.getByRole('button', { name: 'Undo this action' })
    const lockedUndo = screen.getByRole('button', { name: 'Undo newer actions first' })

    expect(latestUndo).toBeEnabled()
    expect(lockedUndo).toBeDisabled()
    await user.click(latestUndo)
    expect(undoLastHistoryAction).toHaveBeenCalledOnce()
  })

  it('shows one-time money movements with their direction and note', () => {
    store.cashMovements = [{
      id: 'movement-1',
      direction: 'inflow',
      amount: 25_000,
      dateTime: '2026-07-12T11:00:00.000Z',
      note: 'Refund',
      createdAt: '2026-07-12T11:00:00.000Z',
    }]
    store.historyUndoEntries = [{
      id: 'undo-movement',
      action: 'cash_movement_saved',
      entity: 'cashMovements',
      entityId: 'movement-1',
      sequence: 2,
      createdAt: '2026-07-12T11:00:00.000Z',
    }]

    render(
      <LocaleProvider locale="en">
        <HistoryPanel />
      </LocaleProvider>,
    )

    expect(screen.getByText('One-time income')).toBeInTheDocument()
    expect(screen.getByText('Jul 12, 2026 · +25,000 · Refund')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Undo this action' })).toBeEnabled()
  })

  it('labels a linked inflow as borrowed money', () => {
    store.cashMovements = [{
      id: 'movement-borrowed',
      direction: 'inflow',
      amount: 10_000,
      dateTime: '2026-07-12T11:00:00.000Z',
      borrowingRepaymentCheckpointId: 'repayment',
      createdAt: '2026-07-12T11:00:00.000Z',
    }]
    store.historyUndoEntries = []

    render(
      <LocaleProvider locale="en">
        <HistoryPanel />
      </LocaleProvider>,
    )

    expect(screen.getByText('Borrowed money')).toBeInTheDocument()
    expect(screen.getByText('Jul 12, 2026 · +10,000')).toBeInTheDocument()
  })

  it('labels an outflow funded from financial protection', () => {
    store.cashMovements = [{
      id: 'movement-protection',
      direction: 'outflow',
      amount: 500_000,
      dateTime: '2026-07-12T11:00:00.000Z',
      fundingSource: 'financial_protection',
      createdAt: '2026-07-12T11:00:00.000Z',
    }]
    store.historyUndoEntries = []

    render(
      <LocaleProvider locale="en">
        <HistoryPanel />
      </LocaleProvider>,
    )

    expect(screen.getByText('Expense from financial protection')).toBeInTheDocument()
    expect(screen.getByText('Jul 12, 2026 · −500,000')).toBeInTheDocument()
  })

  it('shows a completed one-time planned event and makes it undoable', () => {
    store.financialCheckpoints = [rent, completedBonus]
    store.checkpointOccurrenceResolutions = [resolution]
    store.cashMovements = []
    store.historyUndoEntries = [{
      id: 'undo-bonus',
      action: 'checkpoint_resolved',
      entity: 'financialCheckpoints',
      entityId: completedBonus.id,
      sequence: 3,
      createdAt: completedBonus.updatedAt,
    }]

    render(
      <LocaleProvider locale="en">
        <HistoryPanel />
      </LocaleProvider>,
    )

    expect(screen.getByText('Jul 12, 2026 · Bonus · due Jul 14, 2026 · completed · 25,000')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Undo this action' })).toBeEnabled()
  })

  it('shows a goal contribution with its own fixed amount instead of the full goal total', () => {
    const goal: FinancialCheckpoint = {
      id: 'goal',
      title: 'Emergency fund',
      kind: 'saving_goal',
      effect: 'target_reserve',
      amount: 600,
      date: '2026-12-20',
      recurrence: 'none',
      status: 'planned',
      goal: { initialSavedAmount: 100 },
      createdAt: '2026-07-01T00:00:00.000Z',
      updatedAt: '2026-07-01T00:00:00.000Z',
    }
    const goalResolution: CheckpointOccurrenceResolution = {
      id: 'goal:goal:2026-07-01',
      checkpointId: goal.id,
      occurrenceDate: '2026-07-01',
      status: 'completed',
      resolutionKind: 'goal_contribution',
      amount: 83.34,
      plannedDate: '2026-07-15',
      resolvedAt: '2026-07-15T12:00:00.000Z',
    }
    store.financialCheckpoints = [goal]
    store.checkpointOccurrenceResolutions = [goalResolution]
    store.cashMovements = []
    store.historyUndoEntries = [{
      id: 'undo-goal-contribution',
      action: 'checkpoint_occurrence_resolved',
      entity: 'checkpointOccurrenceResolutions',
      entityId: goalResolution.id,
      sequence: 4,
      createdAt: goalResolution.resolvedAt,
    }]

    render(
      <LocaleProvider locale="en">
        <HistoryPanel />
      </LocaleProvider>,
    )

    expect(screen.getByText('Savings contribution')).toBeInTheDocument()
    expect(screen.getByText('Jul 15, 2026 · Emergency fund · planned Jul 15, 2026 · completed · 83.34')).toBeInTheDocument()
  })
})
