import { create } from 'zustand'

import {
  getEffectiveAccessTier,
  useAccessStore,
} from '@/app/access/access-store'
import type {
  AppStore,
  AppStoreState,
} from '@/app/state/app-store.types'
import {
  addBalanceCorrectionAndRecalculate,
  addCashMovementAndRecalculate,
  addCategoryAndRecalculate,
  addCheckpointAndRecalculate,
  addOptionalExpenseAndRecalculate,
  deleteCategoryAndRecalculate,
  deleteCheckpointAndRecalculate,
  exportAppBackupJson,
  exportAppDataCsv,
  importAppBackupJson,
  loadAppDataWithPlan,
  recordGuidanceProgress,
  resetAppDataAndRecalculate,
  resolveCheckpointOccurrenceAndRecalculate,
  resolveGoalContributionAndRecalculate,
  saveDailyCheckInAndRecalculate,
  simulatePurchaseWithPlan,
  type AppDataWithPlan,
  updateCategoryAndRecalculate,
  updateCheckpointAndRecalculate,
  updateSettingsAndRecalculate,
  undoLastHistoryActionAndRecalculate,
} from '@/storage/app-data-service'
import { todayKey } from '@/shared/lib/date'

async function loadAppState() {
  return loadAppDataWithPlan()
}

export const useAppStore = create<AppStore>((set) => {
  type StorePatch = Partial<AppStoreState>
  interface StoreActionOptions {
    before?: StorePatch
    errorFallbackMessage: string
    onError?: StorePatch
    onSuccess?: StorePatch
  }

  function getCurrentAccessTier() {
    return getEffectiveAccessTier(useAccessStore.getState())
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
      return nextState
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
    financialCheckpoints: [],
    guidanceProgress: [],
    historyUndoEntries: [],
    checkpointOccurrenceResolutions: [],
    dailyCheckIns: [],
    balanceCorrections: [],
    cashMovements: [],
    optionalExpenses: [],
    affordabilityChecks: [],
    categories: [],
    settings: null,
    snapshot: null,
    status: 'idle',
    errorMessage: null,
    actionErrorMessage: null,
    affordabilityResult: null,
    isSaving: false,
    isCheckingAffordability: false,
    initialize: async () => {
      await loadStateIntoStore('Unknown startup error')
    },
    refresh: async () => {
      await loadStateIntoStore('Unknown refresh error')
    },
    recordGuidanceProgress: async (input) => {
      set({ actionErrorMessage: null })

      try {
        const guidanceProgress = await recordGuidanceProgress(input)
        set({ guidanceProgress })
      } catch (error) {
        set({
          actionErrorMessage: getErrorMessage(error, 'Unable to save onboarding progress.'),
        })
        throw error
      }
    },
    addCheckpoint: async (input) => {
      await runMutation(() => addCheckpointAndRecalculate(
        input,
        todayKey(),
        getCurrentAccessTier(),
      ), {
        before: { isSaving: true },
        errorFallbackMessage: 'Unknown checkpoint save error',
        onError: { isSaving: false },
        onSuccess: { affordabilityResult: null, isSaving: false },
      })
    },
    updateCheckpoint: async (input) => {
      await runMutation(() => updateCheckpointAndRecalculate(
        input,
        todayKey(),
        getCurrentAccessTier(),
      ), {
        errorFallbackMessage: 'Unknown checkpoint update error',
        onSuccess: { affordabilityResult: null },
      })
    },
    resolveCheckpointOccurrence: async (input) => {
      await runMutation(() => resolveCheckpointOccurrenceAndRecalculate(input), {
        errorFallbackMessage: 'Unknown checkpoint occurrence update error',
        onSuccess: { affordabilityResult: null },
      })
    },
    resolveGoalContribution: async (input) => {
      await runMutation(() => resolveGoalContributionAndRecalculate(input), {
        errorFallbackMessage: 'Unknown savings contribution update error',
        onSuccess: { affordabilityResult: null },
      })
    },
    deleteCheckpoint: async (id) => {
      await runMutation(() => deleteCheckpointAndRecalculate(id), {
        errorFallbackMessage: 'Unknown checkpoint delete error',
        onSuccess: { affordabilityResult: null },
      })
    },
    addBalanceCorrection: async (input) => {
      await runMutation(() => addBalanceCorrectionAndRecalculate(input), {
        before: { isSaving: true },
        errorFallbackMessage: 'Unknown balance correction error',
        onError: { isSaving: false },
        onSuccess: { affordabilityResult: null, isSaving: false },
      })
    },
    addCashMovement: async (input) => {
      await runMutation(() => addCashMovementAndRecalculate(
        input,
        todayKey(),
        getCurrentAccessTier(),
      ), {
        before: { isSaving: true },
        errorFallbackMessage: 'Unknown cash movement save error',
        onError: { isSaving: false },
        onSuccess: { affordabilityResult: null, isSaving: false },
      })
    },
    saveDailyCheckIn: async (input) => {
      await runMutation(() => saveDailyCheckInAndRecalculate(input), {
        before: { isSaving: true },
        errorFallbackMessage: 'Unknown check-in save error',
        onError: { isSaving: false },
        onSuccess: { affordabilityResult: null, isSaving: false },
      })
    },
    addOptionalExpense: async (input) => {
      await runMutation(() => addOptionalExpenseAndRecalculate(input), {
        before: { isSaving: true },
        errorFallbackMessage: 'Unknown expense save error',
        onError: { isSaving: false },
        onSuccess: { affordabilityResult: null, isSaving: false },
      })
    },
    addCategory: async (input) => {
      const nextState = await runMutation(() => addCategoryAndRecalculate(input), {
        errorFallbackMessage: 'Unknown category save error',
      })
      const normalizedName = input.name.trim()
      const category = nextState.categories.find((item) => (
        !item.isSystem && item.name === normalizedName
      ))

      if (!category) {
        throw new Error('Category was not found after it was saved.')
      }

      return category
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
    exportCsv: async () => {
      return runAction(() => exportAppDataCsv(), {
        errorFallbackMessage: 'Unknown CSV export error',
      })
    },
    importBackupJson: async (json) => {
      await runMutation(() => importAppBackupJson(json), {
        errorFallbackMessage: 'Unknown backup import error',
        onSuccess: { affordabilityResult: null },
      })
    },
    resetAppData: async () => {
      await runMutation(() => resetAppDataAndRecalculate(), {
        before: { isSaving: true },
        errorFallbackMessage: 'Unable to reset local app data.',
        onError: { isSaving: false },
        onSuccess: { affordabilityResult: null, isSaving: false },
      })
    },
    simulatePurchase: async (input) => {
      await runAction(
        async () => {
          const result = await simulatePurchaseWithPlan(input, todayKey())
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
    undoLastHistoryAction: async () => {
      await runMutation(() => undoLastHistoryActionAndRecalculate(), {
        before: { isSaving: true },
        errorFallbackMessage: 'Unknown history undo error',
        onError: { isSaving: false },
        onSuccess: { affordabilityResult: null, isSaving: false },
      })
    },
  }
})
