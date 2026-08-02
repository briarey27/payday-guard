import type { ComponentProps } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  ANONYMOUS_ACCESS_STATE,
  useAccessStore,
} from '@/app/access/access-store'
import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const exportBackupJson = vi.fn()
const exportCsv = vi.fn()
const importBackupJson = vi.fn()
const updateSettings = vi.fn()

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
  exportCsv,
  financialCheckpoints: [],
  guidanceProgress: [],
  historyUndoEntries: [],
  importBackupJson,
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
  updateSettings,
  undoLastHistoryAction: vi.fn(),
} satisfies AppStore

vi.mock('@/app/state/app-store', () => ({
  useAppStore: vi.fn((selector: (state: AppStore) => unknown) => selector(store)),
}))

function renderSettingsScreen(props: ComponentProps<typeof SettingsScreen> = {}) {
  return render(
    <LocaleProvider locale="en">
      <MemoryRouter>
        <SettingsScreen {...props} />
      </MemoryRouter>
    </LocaleProvider>,
  )
}

describe('SettingsScreen backup panel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    globalThis.localStorage.removeItem('nuqora:dev-access-tier')
    useAccessStore.setState({
      ...ANONYMOUS_ACCESS_STATE,
      entitlementStatus: 'active',
      identityStatus: 'authenticated',
      tier: 'full',
    }, true)
    exportBackupJson.mockResolvedValue('{"version":3}')
    exportCsv.mockResolvedValue('\uFEFF"Record type"\r\n')
    importBackupJson.mockResolvedValue(undefined)
    updateSettings.mockResolvedValue(undefined)
    store.settings = DEFAULT_SETTINGS
    Object.defineProperty(globalThis.URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:backup-json'),
    })
    Object.defineProperty(globalThis.URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    })
  })

  it('renders JSON backup actions and a separate read-only CSV export', () => {
    renderSettingsScreen()

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    const panel = screen.getByRole('heading', { name: 'Export or import JSON' }).closest('article')

    expect(panel).not.toBeNull()
    expect(within(panel as HTMLElement).queryByRole('textbox')).not.toBeInTheDocument()
    expect(within(panel as HTMLElement).getAllByRole('button')).toHaveLength(3)
    expect(within(panel as HTMLElement).getByRole('button', { name: 'Export' })).toBeInTheDocument()
    expect(within(panel as HTMLElement).getByRole('button', { name: 'Import' })).toBeInTheDocument()
    expect(within(panel as HTMLElement).getByRole('button', { name: 'Export CSV' })).toBeInTheDocument()
    expect(panel).toHaveTextContent('Use JSON to restore the app')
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

  it('exports CSV data as a downloaded file', async () => {
    const user = userEvent.setup()
    let downloadedFileName = ''
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function clickAnchor(this: HTMLAnchorElement) {
      downloadedFileName = this.download
    })

    renderSettingsScreen()

    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    await waitFor(() => {
      expect(exportCsv).toHaveBeenCalledOnce()
    })
    expect(globalThis.URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
    expect(downloadedFileName).toMatch(/^payday-guard-export-\d{4}-\d{2}-\d{2}\.csv$/)
    expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledWith('blob:backup-json')

    clickSpy.mockRestore()
  })

  it('shows only editable preferences and saves theme and calculation mode', async () => {
    const user = userEvent.setup()

    const { container } = renderSettingsScreen()

    expect(screen.queryByText('Records')).not.toBeInTheDocument()
    expect(screen.queryByText('Optional expenses')).not.toBeInTheDocument()
    expect(screen.queryByText('Personalization')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Your name')).not.toBeInTheDocument()

    await user.click(screen.getByText('Dark'))

    expect(screen.getByRole('radio', { name: /Simple/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Detailed/ })).toBeEnabled()
    await user.click(screen.getByRole('radio', { name: /Detailed/ }))

    await user.click(screen.getByRole('button', { name: 'Save preferences' }))

    await waitFor(() => {
      expect(updateSettings).toHaveBeenCalledWith(expect.objectContaining({
        calculationMode: 'detailed',
        displayName: undefined,
        locale: 'en',
        theme: 'dark',
      }))
    })
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Settings saved.')
    expect(container).not.toContainElement(status)
  })

  it('keeps explained engine rules in a collapsed additional settings card', async () => {
    const user = userEvent.setup()

    renderSettingsScreen()

    expect(screen.getByLabelText('Language')).toBeVisible()
    const summary = screen.getByText('Additional settings').closest('summary')
    const details = summary?.closest('details')

    expect(summary).not.toBeNull()
    expect(details).not.toHaveAttribute('open')
    expect(screen.getByLabelText('Reserve buffer')).not.toBeVisible()

    await user.click(summary as HTMLElement)

    expect(details).toHaveAttribute('open')
    expect(screen.getByLabelText('Reserve buffer')).toBeVisible()
    expect(screen.getByText('Amount the calculation always keeps outside everyday spending.')).toBeVisible()
    expect(screen.getByText('Shows a warning when the calculated daily limit falls below this amount.')).toBeVisible()
    expect(screen.queryByLabelText('Active planning target')).not.toBeInTheDocument()
  })

  it('hides detailed tracking and advanced calculation settings for Free', () => {
    useAccessStore.setState(ANONYMOUS_ACCESS_STATE, true)

    renderSettingsScreen()

    expect(screen.queryByRole('radio', { name: /Detailed/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Additional settings')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Language')).toBeVisible()
    expect(screen.getByText('Dark')).toBeVisible()
  })

  it('switches effective Free and Full plans in local development', async () => {
    const user = userEvent.setup()
    useAccessStore.setState(ANONYMOUS_ACCESS_STATE, true)

    renderSettingsScreen()

    expect(screen.getByRole('heading', { name: 'Dev plan switch' })).toBeVisible()
    expect(screen.getByRole('radio', { name: 'Free' })).toBeChecked()
    expect(screen.queryByRole('radio', { name: /Detailed/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Full' }))

    expect(screen.getByRole('radio', { name: 'Full' })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Detailed/ })).toBeEnabled()
    expect(screen.getByText('Additional settings')).toBeInTheDocument()
    expect(globalThis.localStorage.getItem('nuqora:dev-access-tier')).toBe('full')

    await user.click(screen.getByRole('radio', { name: 'Free' }))

    expect(screen.queryByRole('radio', { name: /Detailed/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Additional settings')).not.toBeInTheDocument()
  })

  it('shows only language and theme during onboarding and continues after saving', async () => {
    const user = userEvent.setup()
    const onPreferencesSaved = vi.fn()

    renderSettingsScreen({ onboarding: true, onPreferencesSaved })

    expect(screen.getByText('Before we begin')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Choose your language and theme' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue to setup' }).closest('form')).not.toHaveClass('card')
    expect(screen.getByLabelText('Language')).toBeVisible()
    expect(screen.getByText('Dark')).toBeVisible()
    expect(screen.queryByLabelText('Your name')).not.toBeInTheDocument()
    expect(screen.queryByText('Calculation mode')).not.toBeInTheDocument()
    expect(screen.queryByText('Export or import JSON')).not.toBeInTheDocument()

    await user.click(screen.getByText('Dark'))
    await user.click(screen.getByRole('button', { name: 'Continue to setup' }))

    await waitFor(() => {
      expect(updateSettings).toHaveBeenCalledWith(expect.objectContaining({
        locale: 'en',
        theme: 'dark',
      }))
      expect(onPreferencesSaved).toHaveBeenCalledOnce()
    })
  })
})
