import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import {
  type ManagedSettingsHookParams,
  hasPositiveAmount,
  readIncomeDraft,
  runDeleteWithEditReset,
  sortLatestByDate,
} from '@/features/settings/hooks/shared'
import { useI18n } from '@/shared/i18n/useI18n'

export function useSettingsIncomes({ runManagedAction, setNotice }: ManagedSettingsHookParams) {
  const { t } = useI18n()
  const incomes = useAppStore(appStoreSelectors.incomes)
  const addIncome = useAppStore(appStoreSelectors.addIncome)
  const updateIncome = useAppStore(appStoreSelectors.updateIncome)
  const deleteIncome = useAppStore(appStoreSelectors.deleteIncome)

  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null)

  const recentIncomes = useMemo(() => sortLatestByDate(incomes), [incomes])

  async function handleIncomeCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const draft = readIncomeDraft(formData)

    if (!draft.title || !draft.date || !hasPositiveAmount(draft.amount)) {
      setNotice(t('message.incomeRequired'))
      return
    }

    await runManagedAction(
      'income-create',
      async () => {
        await addIncome(draft)
        event.currentTarget.reset()
      },
      t('message.incomeSaved'),
    )
  }

  async function handleIncomeUpdate(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const draft = readIncomeDraft(formData)

    if (!draft.title || !draft.date || !hasPositiveAmount(draft.amount)) {
      setNotice(t('message.incomeEditRequired'))
      return
    }

    await runManagedAction(
      `income-update:${id}`,
      async () => {
        await updateIncome({
          id,
          ...draft,
        })
        setEditingIncomeId(null)
      },
      t('message.incomeUpdated'),
    )
  }

  async function handleIncomeDelete(id: string) {
    await runDeleteWithEditReset({
      actionKey: `income-delete:${id}`,
      deleteItem: deleteIncome,
      editingId: editingIncomeId,
      id,
      runManagedAction,
      setEditingId: setEditingIncomeId,
      successMessage: t('message.incomeDeleted'),
    })
  }

  return {
    editingIncomeId,
    handleIncomeCreate,
    handleIncomeDelete,
    handleIncomeUpdate,
    incomes,
    recentIncomes,
    setEditingIncomeId,
  }
}
