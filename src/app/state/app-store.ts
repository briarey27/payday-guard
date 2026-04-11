import { create } from 'zustand'

import { checkAffordability } from '@/domain/engine/calculation-engine'
import type {
  AppStore,
  AppStoreState,
  CheckExpenseAffordabilityInput,
} from '@/app/state/app-store.types'
import {
  addCategoryAndRecalculate,
  addExpenseAndRecalculate,
  addIncomeAndRecalculate,
  addObligationAndRecalculate,
  deleteCategoryAndRecalculate,
  deleteExpenseAndRecalculate,
  deleteIncomeAndRecalculate,
  deleteObligationAndRecalculate,
  exportAppBackupJson,
  importAppBackupJson,
  loadAppDataWithPlan,
  type AppDataWithPlan,
  updateCategoryAndRecalculate,
  updateExpenseAndRecalculate,
  updateIncomeAndRecalculate,
  updateObligationAndRecalculate,
  updateSettingsAndRecalculate,
} from '@/storage/app-data-service'
import { todayKey } from '@/shared/lib/date'

async function loadAppState() {
  return loadAppDataWithPlan()
}

export const useAppStore = create<AppStore>((set, get) => {
  type StorePatch = Partial<AppStoreState>
  interface StoreActionOptions {
    before?: StorePatch
    errorFallbackMessage: string
    onError?: StorePatch
    onSuccess?: StorePatch
  }

  function getErrorMessage(error: unknown, fallbackMessage: string) {
    return error instanceof Error ? error.message : fallbackMessage
  }

  function applyReadyState(nextState: AppDataWithPlan, overrides: StorePatch = {}) {
    set({
      ...nextState,
      status: 'ready',
      ...overrides,
    })
  }

  async function loadStateIntoStore(errorFallbackMessage: string) {
    set({ status: 'loading', errorMessage: null })

    try {
      const nextState = await loadAppState()
      applyReadyState(nextState)
    } catch (error) {
      set({ status: 'error', errorMessage: getErrorMessage(error, errorFallbackMessage) })
    }
  }

  async function runMutation(
    work: () => Promise<AppDataWithPlan>,
    options: StoreActionOptions,
  ) {
    set({ actionErrorMessage: null, ...options.before })

    try {
      const nextState = await work()
      applyReadyState(nextState, options.onSuccess)
    } catch (error) {
      set({
        actionErrorMessage: getErrorMessage(error, options.errorFallbackMessage),
        ...options.onError,
      })
      throw error
    }
  }

  async function runAction<T>(
    work: () => Promise<T>,
    options: StoreActionOptions,
  ): Promise<T> {
    set({ actionErrorMessage: null, ...options.before })

    try {
      const result = await work()
      if (options.onSuccess) {
        set(options.onSuccess)
      }
      return result
    } catch (error) {
      set({
        actionErrorMessage: getErrorMessage(error, options.errorFallbackMessage),
        ...options.onError,
      })
      throw error
    }
  }

  return {
    categories: [],
    expenses: [],
    incomes: [],
    obligations: [],
    settings: null,
    snapshot: null,
    status: 'idle',
    errorMessage: null,
    actionErrorMessage: null,
    affordabilityResult: null,
    isSavingExpense: false,
    isCheckingAffordability: false,
    initialize: async () => {
      await loadStateIntoStore('Unknown startup error')
    },
    refresh: async () => {
      await loadStateIntoStore('Unknown refresh error')
    },
    addExpense: async (input) => {
      await runMutation(() => addExpenseAndRecalculate(input), {
        before: { isSavingExpense: true },
        errorFallbackMessage: 'Unknown expense save error',
        onError: { isSavingExpense: false },
        onSuccess: { affordabilityResult: null, isSavingExpense: false },
      })
    },
    addCategory: async (input) => {
      await runMutation(() => addCategoryAndRecalculate(input), {
        errorFallbackMessage: 'Unknown category save error',
      })
    },
    updateCategory: async (input) => {
      await runMutation(() => updateCategoryAndRecalculate(input), {
        errorFallbackMessage: 'Unknown category update error',
      })
    },
    deleteCategory: async (id) => {
      await runMutation(() => deleteCategoryAndRecalculate(id), {
        errorFallbackMessage: 'Unknown category delete error',
      })
    },
    updateExpense: async (input) => {
      await runMutation(() => updateExpenseAndRecalculate(input), {
        errorFallbackMessage: 'Unknown expense update error',
        onSuccess: { affordabilityResult: null },
      })
    },
    deleteExpense: async (id) => {
      await runMutation(() => deleteExpenseAndRecalculate(id), {
        errorFallbackMessage: 'Unknown expense delete error',
        onSuccess: { affordabilityResult: null },
      })
    },
    addIncome: async (input) => {
      await runMutation(() => addIncomeAndRecalculate(input), {
        errorFallbackMessage: 'Unknown income save error',
      })
    },
    updateIncome: async (input) => {
      await runMutation(() => updateIncomeAndRecalculate(input), {
        errorFallbackMessage: 'Unknown income update error',
      })
    },
    deleteIncome: async (id) => {
      await runMutation(() => deleteIncomeAndRecalculate(id), {
        errorFallbackMessage: 'Unknown income delete error',
      })
    },
    addObligation: async (input) => {
      await runMutation(() => addObligationAndRecalculate(input), {
        errorFallbackMessage: 'Unknown obligation save error',
      })
    },
    updateObligation: async (input) => {
      await runMutation(() => updateObligationAndRecalculate(input), {
        errorFallbackMessage: 'Unknown obligation update error',
      })
    },
    deleteObligation: async (id) => {
      await runMutation(() => deleteObligationAndRecalculate(id), {
        errorFallbackMessage: 'Unknown obligation delete error',
      })
    },
    updateSettings: async (input) => {
      await runMutation(() => updateSettingsAndRecalculate(input), {
        errorFallbackMessage: 'Unknown settings save error',
      })
    },
    exportBackupJson: async () => {
      return runAction(() => exportAppBackupJson(), {
        errorFallbackMessage: 'Unknown backup export error',
      })
    },
    importBackupJson: async (json) => {
      await runMutation(() => importAppBackupJson(json), {
        errorFallbackMessage: 'Unknown backup import error',
        onSuccess: { affordabilityResult: null },
      })
    },
    checkExpenseAffordability: async (input: CheckExpenseAffordabilityInput) => {
      await runAction(
        async () => {
          const state = get()

          if (state.settings === null) {
            throw new Error('Settings are not loaded yet.')
          }

          const result = checkAffordability({
            today: todayKey(),
            expenses: state.expenses,
            incomes: state.incomes,
            obligations: state.obligations,
            settings: state.settings,
            amount: input.amount,
            categoryId: input.categoryId,
            note: input.note,
          })

          set({ affordabilityResult: result, isCheckingAffordability: false })
        },
        {
          before: { isCheckingAffordability: true },
          errorFallbackMessage: 'Unknown affordability error',
          onError: { isCheckingAffordability: false },
        },
      )
    },
    clearAffordabilityResult: () => {
      set({ affordabilityResult: null, actionErrorMessage: null })
    },
  }
})
