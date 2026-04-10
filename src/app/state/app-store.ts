import { create } from 'zustand'

import {
  calculateFinancialSnapshot,
  type CalculationSnapshot,
} from '@/domain/engine/calculation-engine'
import type {
  Category,
  Expense,
  IncomeEvent,
  Obligation,
  Settings,
} from '@/domain/types'
import { ensureBootstrapData } from '@/storage/bootstrap'
import { repositories } from '@/storage/repositories'
import { todayKey } from '@/shared/lib/date'

type AppStatus = 'idle' | 'loading' | 'ready' | 'error'

interface AppState {
  categories: Category[]
  expenses: Expense[]
  incomes: IncomeEvent[]
  obligations: Obligation[]
  settings: Settings | null
  snapshot: CalculationSnapshot | null
  status: AppStatus
  errorMessage: string | null
  initialize: () => Promise<void>
  refresh: () => Promise<void>
}

async function loadAppState() {
  await ensureBootstrapData()

  const [categories, expenses, incomes, obligations, settings] = await Promise.all([
    repositories.categories.list(),
    repositories.expenses.list(),
    repositories.incomes.list(),
    repositories.obligations.list(),
    repositories.settings.get('default'),
  ])

  if (!settings) {
    throw new Error('Default settings are missing from the local store.')
  }

  const snapshot = calculateFinancialSnapshot({
    today: todayKey(),
    expenses,
    incomes,
    obligations,
    settings,
  })

  return { categories, expenses, incomes, obligations, settings, snapshot }
}

export const useAppStore = create<AppState>((set) => ({
  categories: [],
  expenses: [],
  incomes: [],
  obligations: [],
  settings: null,
  snapshot: null,
  status: 'idle',
  errorMessage: null,
  initialize: async () => {
    set({ status: 'loading', errorMessage: null })

    try {
      const nextState = await loadAppState()
      set({ ...nextState, status: 'ready' })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown startup error'
      set({ status: 'error', errorMessage: message })
    }
  },
  refresh: async () => {
    set({ status: 'loading', errorMessage: null })

    try {
      const nextState = await loadAppState()
      set({ ...nextState, status: 'ready' })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown refresh error'
      set({ status: 'error', errorMessage: message })
    }
  },
}))
