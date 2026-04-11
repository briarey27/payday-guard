import { categoryKindOptions } from '@/features/settings/options'
import type { CategoryCreateCardProps } from '@/features/settings/settings-screen.types'

export function CategoryCreateCard({ onSubmit, pendingAction }: CategoryCreateCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Categories</p>
      <h3>Add a custom expense category</h3>
      <form className="inline-form" onSubmit={(event) => void onSubmit(event)}>
        <label className="field field--full">
          <span>Name</span>
          <input name="name" placeholder="Pets" type="text" />
        </label>
        <label className="field">
          <span>Kind</span>
          <select defaultValue="optional" name="kind">
            {categoryKindOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="form-actions">
          <button className="action-button" disabled={pendingAction === 'category-create'} type="submit">
            {pendingAction === 'category-create' ? 'Saving...' : 'Save category'}
          </button>
        </div>
      </form>
    </article>
  )
}
