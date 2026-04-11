import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import {
  type ManagedSettingsHookParams,
  readCategoryDraft,
  runDeleteWithEditReset,
} from '@/features/settings/hooks/shared'

export function useSettingsCategories({ runManagedAction, setNotice }: ManagedSettingsHookParams) {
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
      setNotice('Category name is required.')
      return
    }

    await runManagedAction(
      'category-create',
      async () => {
        await addCategory(draft)
        event.currentTarget.reset()
      },
      'Category saved.',
    )
  }

  async function handleCategoryUpdate(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const draft = readCategoryDraft(formData)

    if (!draft.name) {
      setNotice('Category name is required.')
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
      'Category updated.',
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
      successMessage: 'Category deleted.',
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
