import { categoryKindOptions } from '@/features/settings/options'
import type { CategoryManagerCardProps } from '@/features/settings/settings-screen.types'

export function CategoryManagerCard({
  categories,
  editingCategoryId,
  onCancelEdit,
  onDelete,
  onStartEdit,
  onUpdateSubmit,
  pendingAction,
}: CategoryManagerCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Manage categories</p>
      <h3>System and custom categories</h3>
      <div className="entry-list">
        {categories.map((category) =>
          editingCategoryId === category.id ? (
            <form className="entry-editor" key={category.id} onSubmit={(event) => void onUpdateSubmit(event, category.id)}>
              <label className="field field--full">
                <span>Name</span>
                <input defaultValue={category.name} name="name" type="text" />
              </label>
              <label className="field">
                <span>Kind</span>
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
                  {pendingAction === `category-update:${category.id}` ? 'Saving...' : 'Save'}
                </button>
                <button className="ghost-button" onClick={onCancelEdit} type="button">
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <article className="entry-card" key={category.id}>
              <div className="entry-card__header">
                <div>
                  <strong>{category.name}</strong>
                  <p className="muted-copy">
                    {category.kind} · {category.isSystem ? 'system' : 'custom'}
                  </p>
                </div>
              </div>
              {category.isSystem ? (
                <p className="muted-copy">System categories stay locked so core flows always have safe defaults.</p>
              ) : (
                <div className="row-actions">
                  <button className="text-button" onClick={() => onStartEdit(category.id)} type="button">
                    Edit
                  </button>
                  <button
                    className="text-button text-button--danger"
                    disabled={pendingAction === `category-delete:${category.id}`}
                    onClick={() => void onDelete(category.id)}
                    type="button"
                  >
                    Delete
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
