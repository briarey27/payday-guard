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
import { useI18n } from '@/shared/i18n/useI18n'

export function useSettingsObligations({ runManagedAction, setNotice }: ManagedSettingsHookParams) {
  const { t } = useI18n()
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
      setNotice(t('message.obligationRequired'))
      return
    }

    await runManagedAction(
      'obligation-create',
      async () => {
        await addObligation(draft)
        event.currentTarget.reset()
      },
      t('message.obligationSaved'),
    )
  }

  async function handleObligationUpdate(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const draft = readObligationDraft(formData)

    if (!draft.title || !draft.dueDate || !hasPositiveAmount(draft.amount)) {
      setNotice(t('message.obligationEditRequired'))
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
      t('message.obligationUpdated'),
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
      successMessage: t('message.obligationDeleted'),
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
