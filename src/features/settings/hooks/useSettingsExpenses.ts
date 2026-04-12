import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import {
  type ManagedSettingsHookParams,
  hasPositiveAmount,
  readExpenseDraft,
  runDeleteWithEditReset,
  sortLatestByDate,
} from '@/features/settings/hooks/shared'
import { useI18n } from '@/shared/i18n/useI18n'

export function useSettingsExpenses({ runManagedAction, setNotice }: ManagedSettingsHookParams) {
  const { t } = useI18n()
  const expenses = useAppStore(appStoreSelectors.expenses)
  const updateExpense = useAppStore(appStoreSelectors.updateExpense)
  const deleteExpense = useAppStore(appStoreSelectors.deleteExpense)

  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null)

  const recentExpenses = useMemo(() => sortLatestByDate(expenses), [expenses])

  async function handleExpenseUpdate(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const draft = readExpenseDraft(formData)

    if (!draft.date || !draft.categoryId || !hasPositiveAmount(draft.amount)) {
      setNotice(t('message.expenseEditRequired'))
      return
    }

    await runManagedAction(
      `expense-update:${id}`,
      async () => {
        await updateExpense({
          id,
          ...draft,
        })
        setEditingExpenseId(null)
      },
      t('message.expenseUpdated'),
    )
  }

  async function handleExpenseDelete(id: string) {
    await runDeleteWithEditReset({
      actionKey: `expense-delete:${id}`,
      deleteItem: deleteExpense,
      editingId: editingExpenseId,
      id,
      runManagedAction,
      setEditingId: setEditingExpenseId,
      successMessage: t('message.expenseDeleted'),
    })
  }

  return {
    editingExpenseId,
    expenses,
    handleExpenseDelete,
    handleExpenseUpdate,
    recentExpenses,
    setEditingExpenseId,
  }
}
