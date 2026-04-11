import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import {
  type ManagedSettingsHookParams,
  readCategoryDraft,
  runDeleteWithEditReset,
} from '@/features/settings/hooks/shared'

export function useSettingsCategories({ runManagedAction, setNotice }: ManagedSettingsHookParams) {
  const categories = useAppStore((state) => state.categories)
  const addCategory = useAppStore((state) => state.addCategory)
  const updateCategory = useAppStore((state) => state.updateCategory)
  const deleteCategory = useAppStore((state) => state.deleteCategory)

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
