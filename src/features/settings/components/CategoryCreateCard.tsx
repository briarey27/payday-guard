import { getCategoryKindOptions } from '@/features/settings/options'
import type { CategoryCreateCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

export function CategoryCreateCard({ onSubmit, pendingAction }: CategoryCreateCardProps) {
  const { t } = useI18n()
  const categoryKindOptions = getCategoryKindOptions(t)

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.category.eyebrow')}</p>
      <h3>{t('settings.category.title')}</h3>
      <form className="inline-form" onSubmit={(event) => void onSubmit(event)}>
        <label className="field field--full">
          <span>{t('fields.name')}</span>
          <input name="name" placeholder="Pets" type="text" />
        </label>
        <label className="field">
          <span>{t('fields.kind')}</span>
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
            {pendingAction === 'category-create' ? t('common.saving') : t('settings.category.save')}
          </button>
        </div>
      </form>
    </article>
  )
}
