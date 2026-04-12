import { getCategoryKindOptions } from '@/features/settings/options'
import type { CategoryManagerCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

export function CategoryManagerCard({
  categories,
  editingCategoryId,
  onCancelEdit,
  onDelete,
  onStartEdit,
  onUpdateSubmit,
  pendingAction,
}: CategoryManagerCardProps) {
  const { t, translateCategoryName } = useI18n()
  const categoryKindOptions = getCategoryKindOptions(t)

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.category.manageEyebrow')}</p>
      <h3>{t('settings.category.manageTitle')}</h3>
      <div className="entry-list">
        {categories.map((category) =>
          editingCategoryId === category.id ? (
            <form className="entry-editor" key={category.id} onSubmit={(event) => void onUpdateSubmit(event, category.id)}>
              <label className="field field--full">
                <span>{t('fields.name')}</span>
                <input defaultValue={category.name} name="name" type="text" />
              </label>
              <label className="field">
                <span>{t('fields.kind')}</span>
                <select defaultValue={category.kind} name="kind">
                  {categoryKindOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="form-actions">
                <button className="action-button" disabled={pendingAction === `category-update:${category.id}`} type="submit">
                  {pendingAction === `category-update:${category.id}` ? t('common.saving') : t('common.save')}
                </button>
                <button className="ghost-button" onClick={onCancelEdit} type="button">
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          ) : (
            <article className="entry-card" key={category.id}>
              <div className="entry-card__header">
                <div>
                  <strong>{translateCategoryName(category)}</strong>
                  <p className="muted-copy">
                    {t(`enum.categoryKind.${category.kind}`)} · {category.isSystem ? t('settings.category.system') : t('settings.category.custom')}
                  </p>
                </div>
              </div>
              {category.isSystem ? (
                <p className="muted-copy">{t('settings.category.systemLocked')}</p>
              ) : (
                <div className="row-actions">
                  <button className="text-button" onClick={() => onStartEdit(category.id)} type="button">
                    {t('common.edit')}
                  </button>
                  <button
                    className="text-button text-button--danger"
                    disabled={pendingAction === `category-delete:${category.id}`}
                    onClick={() => void onDelete(category.id)}
                    type="button"
                  >
                    {t('common.delete')}
                  </button>
                </div>
              )}
            </article>
          ),
        )}
      </div>
    </article>
  )
}
