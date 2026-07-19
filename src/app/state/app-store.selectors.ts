import type { AppStore, AppStoreActions, AppStoreState } from '@/app/state/app-store.types'

export type AppStoreSelector<TResult> = (state: AppStore) => TResult

function createSelector<TResult>(selector: AppStoreSelector<TResult>) {
  return selector
}

function createStateSelector<TKey extends keyof AppStoreState>(key: TKey) {
  return createSelector((state: AppStore) => state[key])
}

function createActionSelector<TKey extends keyof AppStoreActions>(key: TKey) {
  return createSelector((state: AppStore) => state[key])
}

export const appStoreSelectors = {
  actionErrorMessage: createStateSelector('actionErrorMessage'),
  addBalanceCorrection: createActionSelector('addBalanceCorrection'),
  addCashMovement: createActionSelector('addCashMovement'),
  addCategory: createActionSelector('addCategory'),
  addCheckpoint: createActionSelector('addCheckpoint'),
  addOptionalExpense: createActionSelector('addOptionalExpense'),
  affordabilityChecks: createStateSelector('affordabilityChecks'),
  affordabilityResult: createStateSelector('affordabilityResult'),
  balanceCorrections: createStateSelector('balanceCorrections'),
  cashMovements: createStateSelector('cashMovements'),
  categories: createStateSelector('categories'),
  clearAffordabilityResult: createActionSelector('clearAffordabilityResult'),
  dailyCheckIns: createStateSelector('dailyCheckIns'),
  deleteCategory: createActionSelector('deleteCategory'),
  deleteCheckpoint: createActionSelector('deleteCheckpoint'),
  errorMessage: createStateSelector('errorMessage'),
  exportBackupJson: createActionSelector('exportBackupJson'),
  exportCsv: createActionSelector('exportCsv'),
  financialCheckpoints: createStateSelector('financialCheckpoints'),
  guidanceProgress: createStateSelector('guidanceProgress'),
  historyUndoEntries: createStateSelector('historyUndoEntries'),
  checkpointOccurrenceResolutions: createStateSelector('checkpointOccurrenceResolutions'),
  importBackupJson: createActionSelector('importBackupJson'),
  initialize: createActionSelector('initialize'),
  isCheckingAffordability: createStateSelector('isCheckingAffordability'),
  isSaving: createStateSelector('isSaving'),
  optionalExpenses: createStateSelector('optionalExpenses'),
  refresh: createActionSelector('refresh'),
  recordGuidanceProgress: createActionSelector('recordGuidanceProgress'),
  resetAppData: createActionSelector('resetAppData'),
  resolveCheckpointOccurrence: createActionSelector('resolveCheckpointOccurrence'),
  resolveGoalContribution: createActionSelector('resolveGoalContribution'),
  saveDailyCheckIn: createActionSelector('saveDailyCheckIn'),
  settings: createStateSelector('settings'),
  simulatePurchase: createActionSelector('simulatePurchase'),
  snapshot: createStateSelector('snapshot'),
  status: createStateSelector('status'),
  updateCategory: createActionSelector('updateCategory'),
  updateCheckpoint: createActionSelector('updateCheckpoint'),
  updateSettings: createActionSelector('updateSettings'),
  undoLastHistoryAction: createActionSelector('undoLastHistoryAction'),
} as const
