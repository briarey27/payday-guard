import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  ANONYMOUS_ACCESS_STATE,
  useAccessStore,
} from '@/app/access/access-store'
import type { AppStore } from '@/app/state/app-store.types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import { calculateFinancialSnapshot } from '@/domain/engine/calculation-engine'
import type { FinancialCheckpoint } from '@/domain/types'
import { EventsScreen } from '@/features/events/EventsScreen'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

const addCheckpoint = vi.fn()
const deleteCheckpoint = vi.fn()
const updateCheckpoint = vi.fn()
const resolveGoalContribution = vi.fn()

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

const credit: FinancialCheckpoint = {
  id: 'credit',
  title: 'Car loan',
  kind: 'debt_payment',
  effect: 'outflow',
  amount: 10_000,
  dayOfMonth: 5,
  recurrence: 'monthly',
  status: 'planned',
  debt: {
    productType: 'installment_loan',
    payoffAmount: 100_000,
    plannedEndDate: '2027-06-30',
  },
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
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
  deleteCheckpoint,
  errorMessage: null,
  exportBackupJson: vi.fn(),
  exportCsv: vi.fn(),
  financialCheckpoints: [],
  guidanceProgress: [],
  historyUndoEntries: [],
  importBackupJson: vi.fn(),
  initialize: vi.fn(),
  isCheckingAffordability: false,
  isSaving: false,
  optionalExpenses: [],
  refresh: vi.fn(),
  recordGuidanceProgress: vi.fn(),
  resetAppData: vi.fn(),
  resolveCheckpointOccurrence: vi.fn(),
  resolveGoalContribution,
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

function renderEvents(locale: 'en' | 'ru' = 'en') {
  return render(
    <LocaleProvider locale={locale}>
      <EventsScreen />
    </LocaleProvider>,
  )
}

describe('EventsScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAccessStore.setState(ANONYMOUS_ACCESS_STATE, true)
    store.financialCheckpoints = []
    store.checkpointOccurrenceResolutions = []
    store.settings = DEFAULT_SETTINGS
    store.snapshot = null
  })

  it('separates recurring income and payments without counting a reserve goal as a payment', () => {
    store.financialCheckpoints = [
      rent,
      {
        ...rent,
        id: 'salary',
        title: 'Salary',
        kind: 'income',
        effect: 'inflow',
        amount: 160_000,
      },
      {
        ...rent,
        id: 'reserve-goal',
        title: 'Reserve goal',
        kind: 'saving_goal',
        effect: 'target_reserve',
        amount: 40_000,
        recurrence: 'none',
        date: '2026-08-18',
        dayOfMonth: undefined,
      },
    ]

    renderEvents()

    const monthlySummary = screen.getByText('Monthly income').closest('section')
    expect(monthlySummary).not.toBeNull()
    expect(within(monthlySummary!).getByText('+160,000')).toBeInTheDocument()
    expect(within(monthlySummary!).getByText('Monthly payments')).toBeInTheDocument()
    expect(within(monthlySummary!).getByText('−95,000')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Active events' })).toBeInTheDocument()
    expect(screen.getAllByText('Monthly on day 15')).toHaveLength(2)
    expect(screen.queryByText('Payment · Monthly on day 15')).not.toBeInTheDocument()
    expect(screen.getByText('Goal · Aug 18, 2026')).toBeInTheDocument()
    expect(screen.queryByText('Protected')).not.toBeInTheDocument()
  })

  it('keeps the event section heading outside the scrollable list', () => {
    store.financialCheckpoints = [rent]

    renderEvents()

    const heading = screen.getByRole('heading', { name: 'Active events' })
    const eventListScroll = screen.getByLabelText('Active events')

    expect(eventListScroll).toHaveAttribute('tabindex', '0')
    expect(eventListScroll).toContainElement(screen.getByText('Rent'))
    expect(eventListScroll).not.toContainElement(heading)
    expect(heading.closest('article')).toContainElement(eventListScroll)
  })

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

  it('disables event creation and explains the Free limit at five active events', () => {
    store.financialCheckpoints = Array.from({ length: 5 }, (_, index) => ({
      ...rent,
      id: `event-${index}`,
      title: `Event ${index}`,
    }))

    renderEvents()

    expect(screen.getByRole('button', { name: 'Add event' })).toBeDisabled()
    expect(screen.getByText(/Free access supports up to 5 active events/)).toBeVisible()
  })

  it('creates a savings goal with an existing saved amount', async () => {
    const user = userEvent.setup()
    addCheckpoint.mockResolvedValue(undefined)

    renderEvents()
    await user.click(screen.getAllByRole('button', { name: 'Add event' })[0])
    await screen.findByRole('dialog', { name: 'New event' })
    await user.type(screen.getByLabelText('Title'), 'Emergency fund')
    await user.type(screen.getByLabelText('Amount'), '600')
    await user.selectOptions(screen.getByLabelText('Type'), 'target_reserve')
    await user.type(screen.getByLabelText('Date'), '2026-12-20')
    await user.clear(screen.getByLabelText('Already saved'))
    await user.type(screen.getByLabelText('Already saved'), '100')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(addCheckpoint).toHaveBeenCalledWith({
      amount: 600,
      date: '2026-12-20',
      dayOfMonth: undefined,
      effect: 'target_reserve',
      goal: { initialSavedAmount: 100 },
      kind: 'saving_goal',
      recurrence: 'none',
      title: 'Emergency fund',
    })
  })

  it('shows one danger alert and marks the invalid event field', async () => {
    const user = userEvent.setup()

    renderEvents()
    await user.click(screen.getAllByRole('button', { name: 'Add event' })[0])
    await screen.findByRole('dialog', { name: 'New event' })
    await user.type(screen.getByLabelText('Title'), 'Emergency fund')
    await user.type(screen.getByLabelText('Amount'), '600')
    await user.selectOptions(screen.getByLabelText('Type'), 'target_reserve')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    const alert = screen.getByRole('alert')
    const form = screen.getByRole('dialog', { name: 'New event' }).querySelector('form')
    const dateInput = screen.getByLabelText('Date')

    expect(alert).toHaveTextContent('Choose a checkpoint date.')
    expect(screen.getAllByText('Choose a checkpoint date.')).toHaveLength(1)
    expect(form).not.toContainElement(alert)
    expect(dateInput).toHaveAttribute('aria-invalid', 'true')

    await user.type(dateInput, '2026-12-20')
    expect(dateInput).not.toHaveAttribute('aria-invalid')
  })

  it('shows goal progress and lets the user confirm the current contribution', async () => {
    const user = userEvent.setup()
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
      createdAt: '2026-07-01T08:00:00.000Z',
      updatedAt: '2026-07-01T08:00:00.000Z',
    }
    store.financialCheckpoints = [goal]
    store.settings = { ...DEFAULT_SETTINGS, activePlanningTargetId: 'goal' }
    store.snapshot = calculateFinancialSnapshot({
      today: '2026-07-10',
      checkpoints: [goal],
      checkpointOccurrenceResolutions: [],
      balanceCorrections: [{
        id: 'balance',
        amount: 1000,
        dateTime: '2026-07-10T08:00:00.000Z',
        reason: 'manual_correction',
        createdAt: '2026-07-10T08:00:00.000Z',
      }],
      dailyCheckIns: [],
      cashMovements: [],
      optionalExpenses: [],
      settings: store.settings,
    })
    resolveGoalContribution.mockResolvedValue(undefined)

    renderEvents()

    expect(screen.getByText('100 of 600')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Progress for Emergency fund' })).toHaveAttribute('value', '100')
    expect(screen.getByText(/Save 83.34 after income/)).toBeInTheDocument()
    expect(screen.queryByText('active target')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'I saved it' }))
    expect(resolveGoalContribution).toHaveBeenCalledWith({ goalId: 'goal', status: 'completed' })
  })

  it('uses compact Russian labels for an active goal that is over the limit', () => {
    const goal: FinancialCheckpoint = {
      id: 'large-goal',
      title: 'На копилку',
      kind: 'saving_goal',
      effect: 'target_reserve',
      amount: 200_000,
      date: '2026-11-30',
      recurrence: 'none',
      status: 'planned',
      goal: { initialSavedAmount: 0 },
      createdAt: '2026-07-01T08:00:00.000Z',
      updatedAt: '2026-07-01T08:00:00.000Z',
    }
    store.financialCheckpoints = [goal]
    store.settings = { ...DEFAULT_SETTINGS, activePlanningTargetId: goal.id, locale: 'ru' }
    store.snapshot = calculateFinancialSnapshot({
      today: '2026-07-10',
      checkpoints: [goal],
      checkpointOccurrenceResolutions: [],
      balanceCorrections: [{
        id: 'balance',
        amount: 1_000,
        dateTime: '2026-07-10T08:00:00.000Z',
        reason: 'manual_correction',
        createdAt: '2026-07-10T08:00:00.000Z',
      }],
      dailyCheckIns: [],
      cashMovements: [],
      optionalExpenses: [],
      settings: store.settings,
    })

    renderEvents('ru')

    expect(screen.getByText(/^Цель · /)).toBeInTheDocument()
    expect(screen.queryByText(/^Целевой резерв · /)).not.toBeInTheDocument()
    expect(screen.queryByText('активная цель')).not.toBeInTheDocument()
    expect(screen.getByText('вне лимита')).toBeInTheDocument()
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

  it('creates a monthly credit obligation with debt details', async () => {
    const user = userEvent.setup()
    addCheckpoint.mockResolvedValue(undefined)

    renderEvents()
    await user.click(screen.getAllByRole('button', { name: 'Add event' })[0])
    await screen.findByRole('dialog', { name: 'New event' })

    await user.type(screen.getByLabelText('Title'), 'Car loan')
    await user.selectOptions(screen.getByLabelText('Type'), 'credit')
    await user.type(screen.getByLabelText('Monthly payment'), '10000')
    await user.clear(screen.getByLabelText('Day of month'))
    await user.type(screen.getByLabelText('Day of month'), '5')
    await user.type(screen.getByLabelText('Full payoff amount today'), '100000')
    await user.type(screen.getByLabelText('Planned final payment date'), '2027-06-30')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(addCheckpoint).toHaveBeenCalledWith({
      amount: 10_000,
      date: undefined,
      dayOfMonth: 5,
      debt: {
        productType: 'installment_loan',
        payoffAmount: 100_000,
        plannedEndDate: '2027-06-30',
      },
      effect: 'outflow',
      kind: 'debt_payment',
      recurrence: 'monthly',
      title: 'Car loan',
    })
  })

  it('shows the transparent credit projection on an event card', () => {
    store.financialCheckpoints = [credit]

    renderEvents()

    expect(screen.getByText('Fixed-schedule loan · Monthly on day 5')).toBeInTheDocument()
    expect(screen.getByText('Credit details')).toBeInTheDocument()
    expect(screen.getByText('Full payoff amount today')).toBeInTheDocument()
    expect(screen.getByText('100,000')).toBeInTheDocument()
    expect(screen.getByText('Potential difference')).toBeInTheDocument()
    expect(screen.getByText('Facts, not a rating')).toBeInTheDocument()
    expect(screen.getByText(/Bank fees, insurance/)).toBeInTheDocument()
  })

  it('shows a credit card as a monthly obligation without cost analysis', () => {
    store.financialCheckpoints = [{
      ...credit,
      id: 'credit-card',
      title: 'Everyday card',
      debt: { productType: 'credit_card' },
    }]

    renderEvents()

    expect(screen.getByText('Credit card · Monthly on day 5')).toBeInTheDocument()
    expect(screen.getByText(/Cost analysis is not shown/)).toBeInTheDocument()
    expect(screen.queryByText('Potential difference')).not.toBeInTheDocument()
  })

  it('creates a credit card without fixed-schedule analysis fields', async () => {
    const user = userEvent.setup()
    addCheckpoint.mockResolvedValue(undefined)

    renderEvents()
    await user.click(screen.getAllByRole('button', { name: 'Add event' })[0])
    await screen.findByRole('dialog', { name: 'New event' })

    await user.type(screen.getByLabelText('Title'), 'Everyday card')
    await user.selectOptions(screen.getByLabelText('Type'), 'credit')
    await user.type(screen.getByLabelText('Monthly payment'), '5000')
    await user.selectOptions(screen.getByLabelText('Credit product'), 'credit_card')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(screen.queryByLabelText('Full payoff amount today')).not.toBeInTheDocument()
    expect(addCheckpoint).toHaveBeenCalledWith(expect.objectContaining({
      debt: { productType: 'credit_card' },
      effect: 'outflow',
      kind: 'debt_payment',
      recurrence: 'monthly',
    }))
  })

  it('supports the full event lifecycle from creation through permanent deletion', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(globalThis, 'confirm').mockReturnValue(true)
    addCheckpoint.mockResolvedValue(undefined)
    updateCheckpoint.mockResolvedValue(undefined)
    deleteCheckpoint.mockResolvedValue(undefined)

    const view = renderEvents()
    await user.click(screen.getAllByRole('button', { name: 'Add event' })[0])
    await screen.findByRole('dialog', { name: 'New event' })
    await user.type(screen.getByLabelText('Title'), 'Freelance income')
    await user.type(screen.getByLabelText('Amount'), '45000')
    await user.selectOptions(screen.getByLabelText('Type'), 'inflow')
    await user.clear(screen.getByLabelText('Day of month'))
    await user.type(screen.getByLabelText('Day of month'), '10')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(addCheckpoint).toHaveBeenCalledWith({
      amount: 45_000,
      date: undefined,
      dayOfMonth: 10,
      effect: 'inflow',
      kind: 'income',
      recurrence: 'monthly',
      title: 'Freelance income',
    })

    const createdCheckpoint: FinancialCheckpoint = {
      id: 'freelance-income',
      title: 'Freelance income',
      kind: 'income',
      effect: 'inflow',
      amount: 45_000,
      dayOfMonth: 10,
      recurrence: 'monthly',
      status: 'planned',
      createdAt: '2026-07-14T10:00:00.000Z',
      updatedAt: '2026-07-14T10:00:00.000Z',
    }
    store.financialCheckpoints = [createdCheckpoint]
    view.rerender(
      <LocaleProvider locale="en">
        <EventsScreen />
      </LocaleProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await screen.findByRole('dialog', { name: 'Edit event' })
    const title = screen.getByLabelText('Title')
    await user.clear(title)
    await user.type(title, 'Consulting income')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(updateCheckpoint).toHaveBeenCalledWith(expect.objectContaining({
      id: 'freelance-income',
      status: 'planned',
      title: 'Consulting income',
    }))

    const editedCheckpoint = { ...createdCheckpoint, title: 'Consulting income' }
    store.financialCheckpoints = [editedCheckpoint]
    updateCheckpoint.mockClear()
    view.rerender(
      <LocaleProvider locale="en">
        <EventsScreen />
      </LocaleProvider>,
    )

    const activeEventsCard = screen.getByRole('heading', { name: 'Active events' }).closest('article')
    expect(activeEventsCard).not.toBeNull()
    expect(within(activeEventsCard!).queryByRole('button', { name: 'Archived' })).not.toBeInTheDocument()
    expect(within(activeEventsCard!).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const archiveDialog = await screen.findByRole('dialog', { name: 'Edit event' })
    await user.click(within(archiveDialog).getByRole('button', { name: 'Archived' }))
    expect(updateCheckpoint).toHaveBeenCalledWith(expect.objectContaining({
      id: 'freelance-income',
      status: 'archived',
    }))

    store.financialCheckpoints = [{ ...editedCheckpoint, status: 'archived' }]
    updateCheckpoint.mockClear()
    view.rerender(
      <LocaleProvider locale="en">
        <EventsScreen />
      </LocaleProvider>,
    )

    const archivedEventsCard = screen.getByRole('heading', { name: 'Archived events' }).closest('article')
    expect(archivedEventsCard).not.toBeNull()
    expect(within(archivedEventsCard!).queryByRole('button', { name: 'Restore' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const restoreDialog = await screen.findByRole('dialog', { name: 'Edit event' })
    await user.click(within(restoreDialog).getByRole('button', { name: 'Restore' }))
    expect(updateCheckpoint).toHaveBeenCalledWith(expect.objectContaining({
      id: 'freelance-income',
      status: 'planned',
    }))

    store.financialCheckpoints = [editedCheckpoint]
    view.rerender(
      <LocaleProvider locale="en">
        <EventsScreen />
      </LocaleProvider>,
    )

    const restoredEventsCard = screen.getByRole('heading', { name: 'Active events' }).closest('article')
    expect(restoredEventsCard).not.toBeNull()
    expect(within(restoredEventsCard!).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const deleteDialog = await screen.findByRole('dialog', { name: 'Edit event' })
    await user.click(within(deleteDialog).getByRole('button', { name: 'Delete' }))
    expect(confirmSpy).toHaveBeenCalledWith('Delete "Consulting income"? This also removes its saved occurrences.')
    expect(deleteCheckpoint).toHaveBeenCalledWith('freelance-income')
    confirmSpy.mockRestore()
  })
})
