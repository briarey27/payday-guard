import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppShell } from '@/app/AppShell'
import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const initialize = vi.fn()

const store = {
  actionErrorMessage: null,
  addBalanceCorrection: vi.fn(),
  addCategory: vi.fn(),
  addCheckpoint: vi.fn(),
  addOptionalExpense: vi.fn(),
  affordabilityChecks: [],
  affordabilityResult: null,
  balanceCorrections: [],
  categories: [],
  checkpointOccurrenceResolutions: [],
  clearAffordabilityResult: vi.fn(),
  dailyCheckIns: [],
  deleteCategory: vi.fn(),
  deleteCheckpoint: vi.fn(),
  errorMessage: null,
  exportBackupJson: vi.fn(),
  financialCheckpoints: [],
  historyUndoEntries: [],
  importBackupJson: vi.fn(),
  initialize,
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
  updateCheckpoint: vi.fn(),
  updateSettings: vi.fn(),
  undoLastHistoryAction: vi.fn(),
} satisfies AppStore

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

function renderAppShell(route = '/forecast') {
  render(
    <LocaleProvider locale="en">
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route element={<AppShell />} path="/">
            <Route index element={<p>Today route</p>} />
            <Route path="forecast" element={<p>Forecast route</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LocaleProvider>,
  )
}

describe('AppShell settings modal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('opens settings in a bottom sheet from any app screen', async () => {
    const user = userEvent.setup()

    renderAppShell()

    expect(screen.getByText('Forecast route')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Settings' }))

    expect(await screen.findByRole('dialog', { name: 'Settings' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Export or import JSON' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close settings' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument()
    })
  })
})
