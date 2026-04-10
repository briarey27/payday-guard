import { create } from 'zustand'

import { type CalculationSnapshot } from '@/domain/engine/calculation-engine'
import type {
  Category,
  Expense,
  IncomeEvent,
  Obligation,
  Settings,
} from '@/domain/types'
import { loadAppDataWithPlan } from '@/storage/app-data-service'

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
  return loadAppDataWithPlan()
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
