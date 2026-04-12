import { useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { useSettingsBackup } from '@/features/settings/hooks/useSettingsBackup'
import { useSettingsCategories } from '@/features/settings/hooks/useSettingsCategories'
import { useSettingsExpenses } from '@/features/settings/hooks/useSettingsExpenses'
import { useSettingsIncomes } from '@/features/settings/hooks/useSettingsIncomes'
import { useSettingsObligations } from '@/features/settings/hooks/useSettingsObligations'
import { useSettingsRules } from '@/features/settings/hooks/useSettingsRules'
import type { SettingsScreenController } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { todayKey } from '@/shared/lib/date'

export function useSettingsScreenController(): SettingsScreenController {
  const { localizeMessage, translateCategoryName } = useI18n()
  const actionErrorMessage = useAppStore(appStoreSelectors.actionErrorMessage)

  const [notice, setNotice] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<string | null>(null)

  const defaultDate = todayKey()

  const categoryController = useSettingsCategories({ runManagedAction, setNotice })
  const rulesController = useSettingsRules({ runManagedAction, setNotice })
  const incomeController = useSettingsIncomes({ runManagedAction, setNotice })
  const obligationController = useSettingsObligations({ runManagedAction, setNotice })
  const expenseController = useSettingsExpenses({ runManagedAction, setNotice })
  const backupController = useSettingsBackup({ runManagedAction, setNotice })

  const categoryLookup = useMemo(
    () =>
      new Map(
        categoryController.categories.map((category) => [category.id, translateCategoryName(category)]),
      ),
    [categoryController.categories, translateCategoryName],
  )

  async function runManagedAction(actionKey: string, work: () => Promise<void>, successMessage: string) {
    setNotice(null)
    setPendingAction(actionKey)

    try {
      await work()
      setNotice(successMessage)
    } finally {
      setPendingAction(null)
    }
  }

  return {
    actionErrorMessage: actionErrorMessage ? localizeMessage(actionErrorMessage) : null,
    categories: categoryController.categories,
    categoryLookup,
    defaultDate,
    editingCategoryId: categoryController.editingCategoryId,
    editingExpenseId: expenseController.editingExpenseId,
    editingIncomeId: incomeController.editingIncomeId,
    editingObligationId: obligationController.editingObligationId,
    expenses: expenseController.expenses,
    exportedJson: backupController.exportedJson,
    handleBackupExport: backupController.handleBackupExport,
    handleBackupImport: backupController.handleBackupImport,
    handleCategoryCreate: categoryController.handleCategoryCreate,
    handleCategoryDelete: categoryController.handleCategoryDelete,
    handleCategoryUpdate: categoryController.handleCategoryUpdate,
    handleExpenseDelete: expenseController.handleExpenseDelete,
    handleExpenseUpdate: expenseController.handleExpenseUpdate,
    handleIncomeCreate: incomeController.handleIncomeCreate,
    handleIncomeDelete: incomeController.handleIncomeDelete,
    handleIncomeUpdate: incomeController.handleIncomeUpdate,
    handleObligationCreate: obligationController.handleObligationCreate,
    handleObligationDelete: obligationController.handleObligationDelete,
    handleObligationUpdate: obligationController.handleObligationUpdate,
    handleSettingsSubmit: rulesController.handleSettingsSubmit,
    incomes: incomeController.incomes,
    importJson: backupController.importJson,
    notice,
    obligations: obligationController.obligations,
    pendingAction,
    recentExpenses: expenseController.recentExpenses,
    recentIncomes: incomeController.recentIncomes,
    setEditingCategoryId: categoryController.setEditingCategoryId,
    setEditingExpenseId: expenseController.setEditingExpenseId,
    setEditingIncomeId: incomeController.setEditingIncomeId,
    setEditingObligationId: obligationController.setEditingObligationId,
    setImportJson: backupController.setImportJson,
    settings: rulesController.settings,
    settingsFormKey: rulesController.settingsFormKey,
    sortedCategories: categoryController.sortedCategories,
    upcomingObligations: obligationController.upcomingObligations,
  }
}
