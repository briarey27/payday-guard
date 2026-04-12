import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import {
  type ManagedSettingsHookParams,
  readCategoryDraft,
  runDeleteWithEditReset,
} from '@/features/settings/hooks/shared'
import { useI18n } from '@/shared/i18n/useI18n'

export function useSettingsCategories({ runManagedAction, setNotice }: ManagedSettingsHookParams) {
  const { t } = useI18n()
  const categories = useAppStore(appStoreSelectors.categories)
  const addCategory = useAppStore(appStoreSelectors.addCategory)
  const updateCategory = useAppStore(appStoreSelectors.updateCategory)
  const deleteCategory = useAppStore(appStoreSelectors.deleteCategory)

  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null)

  const sortedCategories = useMemo(
    () =>
      [...categories].sort((left, right) => {
        if (left.isSystem !== right.isSystem) {
          return left.isSystem ? -1 : 1
        }

        return left.name.localeCompare(right.name)
      }),
    [categories],
  )

  async function handleCategoryCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const draft = readCategoryDraft(formData)

    if (!draft.name) {
      setNotice(t('message.categoryNameRequired'))
      return
    }

    await runManagedAction(
      'category-create',
      async () => {
        await addCategory(draft)
        event.currentTarget.reset()
      },
      t('message.categorySaved'),
    )
  }

  async function handleCategoryUpdate(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const draft = readCategoryDraft(formData)

    if (!draft.name) {
      setNotice(t('message.categoryNameRequired'))
      return
    }

    await runManagedAction(
      `category-update:${id}`,
      async () => {
        await updateCategory({
          id,
          ...draft,
        })
        setEditingCategoryId(null)
      },
      t('message.categoryUpdated'),
    )
  }

  async function handleCategoryDelete(id: string) {
    await runDeleteWithEditReset({
      actionKey: `category-delete:${id}`,
      deleteItem: deleteCategory,
      editingId: editingCategoryId,
      id,
      runManagedAction,
      setEditingId: setEditingCategoryId,
      successMessage: t('message.categoryDeleted'),
    })
  }

  return {
    categories,
    editingCategoryId,
    handleCategoryCreate,
    handleCategoryDelete,
    handleCategoryUpdate,
    setEditingCategoryId,
    sortedCategories,
  }
}
