import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import { calculateFinancialSnapshot } from '@/domain/engine/calculation-engine'
import type { CheckpointOccurrenceResolution, FinancialCheckpoint } from '@/domain/types'
import { ForecastScreen } from '@/features/forecast/ForecastScreen'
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

const balanceCorrections = [{
  id: 'balance',
  amount: 100_000,
  dateTime: '2026-07-12T09:00:00.000Z',
  reason: 'manual_correction' as const,
  createdAt: '2026-07-12T09:00:00.000Z',
}]

const snapshot = calculateFinancialSnapshot({
  today: '2026-07-12',
  checkpoints: [rent],
  checkpointOccurrenceResolutions: [resolution],
  balanceCorrections,
  dailyCheckIns: [],
  optionalExpenses: [],
  settings: DEFAULT_SETTINGS,
})

const undoLastHistoryAction = vi.fn()

const store: AppStore = {
  actionErrorMessage: null,
  addBalanceCorrection: vi.fn(),
  addCategory: vi.fn(),
  addCheckpoint: vi.fn(),
  addOptionalExpense: vi.fn(),
  affordabilityChecks: [],
  affordabilityResult: null,
  balanceCorrections,
  categories: [],
  checkpointOccurrenceResolutions: [resolution],
  clearAffordabilityResult: vi.fn(),
  dailyCheckIns: [],
  deleteCategory: vi.fn(),
  deleteCheckpoint: vi.fn(),
  errorMessage: null,
  exportBackupJson: vi.fn(),
  financialCheckpoints: [rent],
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
  resetAppData: vi.fn(),
  resolveCheckpointOccurrence: vi.fn(),
  saveDailyCheckIn: vi.fn(),
  settings: DEFAULT_SETTINGS,
  simulatePurchase: vi.fn(),
  snapshot,
  status: 'ready',
  updateCategory: vi.fn(),
  updateCheckpoint: vi.fn(),
  updateSettings: vi.fn(),
  undoLastHistoryAction,
}

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

describe('ForecastScreen history', () => {
  it('shows a completed recurring payment with its payment and due dates', () => {
    render(
      <LocaleProvider locale="en">
        <MemoryRouter>
          <ForecastScreen />
        </MemoryRouter>
      </LocaleProvider>,
    )

    expect(screen.getByText('Recurring checkpoint')).toBeInTheDocument()
    expect(screen.getByText('Jul 12, 2026 · Rent · due Jul 15, 2026 · completed · 95,000')).toBeInTheDocument()
  })

  it('enables undo for the latest history item and locks older undoable items', async () => {
    const user = userEvent.setup()
    undoLastHistoryAction.mockResolvedValue(undefined)

    render(
      <LocaleProvider locale="en">
        <MemoryRouter>
          <ForecastScreen />
        </MemoryRouter>
      </LocaleProvider>,
    )

    const latestUndo = screen.getByRole('button', { name: 'Undo this action' })
    const lockedUndo = screen.getByRole('button', { name: 'Undo newer actions first' })

    expect(latestUndo).toBeEnabled()
    expect(lockedUndo).toBeDisabled()
    await user.click(latestUndo)

    expect(undoLastHistoryAction).toHaveBeenCalledOnce()
  })
})
