import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import type { FinancialCheckpoint } from '@/domain/types'
import { EventsScreen } from '@/features/events/EventsScreen'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const addCheckpoint = vi.fn()
const updateCheckpoint = vi.fn()

const rent: FinancialCheckpoint = {
  id: 'rent',
  title: 'Rent',
  kind: 'rent',
  effect: 'outflow',
  amount: 95_000,
  dayOfMonth: 15,
  recurrence: 'monthly',
  status: 'planned',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const store: AppStore = {
  actionErrorMessage: null,
  addBalanceCorrection: vi.fn(),
  addCashMovement: vi.fn(),
  addCategory: vi.fn(),
  addCheckpoint,
  addOptionalExpense: vi.fn(),
  affordabilityChecks: [],
  affordabilityResult: null,
  balanceCorrections: [],
  cashMovements: [],
  categories: [],
  checkpointOccurrenceResolutions: [],
  clearAffordabilityResult: vi.fn(),
  dailyCheckIns: [],
  deleteCategory: vi.fn(),
  deleteCheckpoint: vi.fn(),
  errorMessage: null,
  exportBackupJson: vi.fn(),
  exportCsv: vi.fn(),
  financialCheckpoints: [],
  historyUndoEntries: [],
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
  snapshot: null,
  status: 'ready',
  updateCategory: vi.fn(),
  updateCheckpoint,
  updateSettings: vi.fn(),
  undoLastHistoryAction: vi.fn(),
}

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

function renderEvents() {
  render(
    <LocaleProvider locale="en">
      <EventsScreen />
    </LocaleProvider>,
  )
}

describe('EventsScreen', () => {
  it('creates a monthly event from the dedicated screen', async () => {
    const user = userEvent.setup()
    store.financialCheckpoints = []
    addCheckpoint.mockResolvedValue(undefined)

    renderEvents()
    await user.click(screen.getAllByRole('button', { name: 'Add event' })[0])

    const dialog = await screen.findByRole('dialog', { name: 'New event' })
    await user.type(screen.getByLabelText('Title'), 'Salary')
    await user.type(screen.getByLabelText('Amount'), '120000')
    await user.selectOptions(screen.getByLabelText('Type'), 'inflow')
    await user.clear(screen.getByLabelText('Day of month'))
    await user.type(screen.getByLabelText('Day of month'), '20')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(dialog).toBeInTheDocument()
    expect(addCheckpoint).toHaveBeenCalledWith({
      amount: 120_000,
      date: undefined,
      dayOfMonth: 20,
      effect: 'inflow',
      kind: 'income',
      recurrence: 'monthly',
      title: 'Salary',
    })
  })

  it('edits an existing event without changing its specific kind', async () => {
    const user = userEvent.setup()
    store.financialCheckpoints = [rent]
    updateCheckpoint.mockResolvedValue(undefined)

    renderEvents()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await screen.findByRole('dialog', { name: 'Edit event' })
    const title = screen.getByLabelText('Title')
    await user.clear(title)
    await user.type(title, 'Home rent')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(updateCheckpoint).toHaveBeenCalledWith(expect.objectContaining({
      id: 'rent',
      kind: 'rent',
      status: 'planned',
      title: 'Home rent',
    }))
  })
})
