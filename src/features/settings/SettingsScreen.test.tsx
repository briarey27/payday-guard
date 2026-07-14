import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const exportBackupJson = vi.fn()
const importBackupJson = vi.fn()

const store = {
  actionErrorMessage: null,
  addBalanceCorrection: vi.fn(),
  addCashMovement: vi.fn(),
  addCategory: vi.fn(),
  addCheckpoint: vi.fn(),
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
  exportBackupJson,
  financialCheckpoints: [],
  historyUndoEntries: [],
  importBackupJson,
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
  updateCheckpoint: vi.fn(),
  updateSettings: vi.fn(),
  undoLastHistoryAction: vi.fn(),
} satisfies AppStore

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

function renderSettingsScreen() {
  render(
    <LocaleProvider locale="en">
      <MemoryRouter>
        <SettingsScreen />
      </MemoryRouter>
    </LocaleProvider>,
  )
}

describe('SettingsScreen backup panel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    exportBackupJson.mockResolvedValue('{"version":3}')
    importBackupJson.mockResolvedValue(undefined)
    Object.defineProperty(globalThis.URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:backup-json'),
    })
    Object.defineProperty(globalThis.URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    })
  })

  it('renders a compact backup panel with only export and import actions', () => {
    renderSettingsScreen()

    const panel = screen.getByRole('heading', { name: 'Export or import JSON' }).closest('article')

    expect(panel).not.toBeNull()
    expect(within(panel as HTMLElement).queryByRole('textbox')).not.toBeInTheDocument()
    expect(within(panel as HTMLElement).getAllByRole('button')).toHaveLength(2)
    expect(within(panel as HTMLElement).getByRole('button', { name: 'Export' })).toBeInTheDocument()
    expect(within(panel as HTMLElement).getByRole('button', { name: 'Import' })).toBeInTheDocument()
  })

  it('exports backup JSON as a downloaded file', async () => {
    const user = userEvent.setup()
    let downloadedFileName = ''
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function clickAnchor(this: HTMLAnchorElement) {
      downloadedFileName = this.download
    })

    renderSettingsScreen()

    await user.click(screen.getByRole('button', { name: 'Export' }))

    await waitFor(() => {
      expect(exportBackupJson).toHaveBeenCalledOnce()
    })
    expect(globalThis.URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
    expect(downloadedFileName).toMatch(/^payday-guard-backup-\d{4}-\d{2}-\d{2}\.json$/)
    expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledWith('blob:backup-json')

    clickSpy.mockRestore()
  })

  it('imports the selected JSON file through the validated backup action', async () => {
    const user = userEvent.setup()
    const file = new File(['{"version":3}'], 'backup.json', { type: 'application/json' })

    renderSettingsScreen()

    await user.upload(screen.getByLabelText('Backup JSON file'), file)

    await waitFor(() => {
      expect(importBackupJson).toHaveBeenCalledWith('{"version":3}')
    })
  })
})
