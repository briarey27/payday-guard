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
  addCategory: createActionSelector('addCategory'),
  addExpense: createActionSelector('addExpense'),
  addIncome: createActionSelector('addIncome'),
  addObligation: createActionSelector('addObligation'),
  affordabilityResult: createStateSelector('affordabilityResult'),
  categories: createStateSelector('categories'),
  checkExpenseAffordability: createActionSelector('checkExpenseAffordability'),
  clearAffordabilityResult: createActionSelector('clearAffordabilityResult'),
  deleteCategory: createActionSelector('deleteCategory'),
  deleteExpense: createActionSelector('deleteExpense'),
  deleteIncome: createActionSelector('deleteIncome'),
  deleteObligation: createActionSelector('deleteObligation'),
  errorMessage: createStateSelector('errorMessage'),
  expenses: createStateSelector('expenses'),
  exportBackupJson: createActionSelector('exportBackupJson'),
  importBackupJson: createActionSelector('importBackupJson'),
  incomes: createStateSelector('incomes'),
  initialize: createActionSelector('initialize'),
  isCheckingAffordability: createStateSelector('isCheckingAffordability'),
  isSavingExpense: createStateSelector('isSavingExpense'),
  obligations: createStateSelector('obligations'),
  refresh: createActionSelector('refresh'),
  settings: createStateSelector('settings'),
  snapshot: createStateSelector('snapshot'),
  status: createStateSelector('status'),
  updateCategory: createActionSelector('updateCategory'),
  updateExpense: createActionSelector('updateExpense'),
  updateIncome: createActionSelector('updateIncome'),
  updateObligation: createActionSelector('updateObligation'),
  updateSettings: createActionSelector('updateSettings'),
} as const
