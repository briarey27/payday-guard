import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import {
  type ManagedSettingsHookParams,
  hasPositiveAmount,
  readObligationDraft,
  runDeleteWithEditReset,
  sortUpcomingByDueDate,
} from '@/features/settings/hooks/shared'

export function useSettingsObligations({ runManagedAction, setNotice }: ManagedSettingsHookParams) {
  const obligations = useAppStore(appStoreSelectors.obligations)
  const addObligation = useAppStore(appStoreSelectors.addObligation)
  const updateObligation = useAppStore(appStoreSelectors.updateObligation)
  const deleteObligation = useAppStore(appStoreSelectors.deleteObligation)

  const [editingObligationId, setEditingObligationId] = useState<string | null>(null)

  const upcomingObligations = useMemo(() => sortUpcomingByDueDate(obligations), [obligations])

  async function handleObligationCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const draft = readObligationDraft(formData)

    if (!draft.title || !draft.dueDate || !hasPositiveAmount(draft.amount)) {
      setNotice('Obligation needs a title, due date, and amount above 0.')
      return
    }

    await runManagedAction(
      'obligation-create',
      async () => {
        await addObligation(draft)
        event.currentTarget.reset()
      },
      'Obligation saved to local storage.',
    )
  }

  async function handleObligationUpdate(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const draft = readObligationDraft(formData)

    if (!draft.title || !draft.dueDate || !hasPositiveAmount(draft.amount)) {
      setNotice('Obligation edit needs a title, due date, and amount above 0.')
      return
    }

    await runManagedAction(
      `obligation-update:${id}`,
      async () => {
        await updateObligation({
          id,
          ...draft,
        })
        setEditingObligationId(null)
      },
      'Obligation updated.',
    )
  }

  async function handleObligationDelete(id: string) {
    await runDeleteWithEditReset({
      actionKey: `obligation-delete:${id}`,
      deleteItem: deleteObligation,
      editingId: editingObligationId,
      id,
      runManagedAction,
      setEditingId: setEditingObligationId,
      successMessage: 'Obligation deleted.',
    })
  }

  return {
    editingObligationId,
    handleObligationCreate,
    handleObligationDelete,
    handleObligationUpdate,
    obligations,
    setEditingObligationId,
    upcomingObligations,
  }
}
