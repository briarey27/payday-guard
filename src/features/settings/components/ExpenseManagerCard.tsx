import type { ExpenseManagerCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatCurrency } from '@/shared/lib/format'

export function ExpenseManagerCard({
  categories,
  categoryLookup,
  currency,
  editingExpenseId,
  expenses,
  onCancelEdit,
  onDelete,
  onStartEdit,
  onUpdateSubmit,
  pendingAction,
}: ExpenseManagerCardProps) {
  const { t, translateCategoryName } = useI18n()

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.expense.manageEyebrow')}</p>
      <h3>{t('settings.expense.manageTitle')}</h3>
      {expenses.length === 0 ? (
        <p>{t('settings.expense.empty')}</p>
      ) : (
        <div className="entry-list">
          {expenses.map((expense) =>
            editingExpenseId === expense.id ? (
              <form className="entry-editor" key={expense.id} onSubmit={(event) => void onUpdateSubmit(event, expense.id)}>
                <label className="field">
                  <span>{t('form.amount')}</span>
                  <input defaultValue={expense.amount} min="0.01" name="amount" step="0.01" type="number" />
                </label>
                <label className="field">
                  <span>{t('fields.date')}</span>
                  <input defaultValue={expense.date} name="date" type="date" />
                </label>
                <label className="field">
                  <span>{t('form.category')}</span>
                  <select defaultValue={expense.categoryId} name="categoryId">
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {translateCategoryName(category)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field field--full">
                  <span>{t('form.note')}</span>
                  <input defaultValue={expense.note ?? ''} name="note" placeholder={t('form.noteOptional')} type="text" />
                </label>
                <div className="form-actions">
                  <button className="action-button" disabled={pendingAction === `expense-update:${expense.id}`} type="submit">
                    {pendingAction === `expense-update:${expense.id}` ? t('common.saving') : t('common.save')}
                  </button>
                  <button className="ghost-button" onClick={onCancelEdit} type="button">
                    {t('common.cancel')}
                  </button>
                </div>
              </form>
            ) : (
              <article className="entry-card" key={expense.id}>
                <div className="entry-card__header">
                  <div>
                    <strong>{categoryLookup.get(expense.categoryId) ?? t('common.unknownCategory')}</strong>
                    <p className="muted-copy">
                      {formatDateForDisplay(expense.date)}
                      {expense.note ? ` · ${expense.note}` : ''}
                    </p>
                  </div>
                  <strong>{formatCurrency(expense.amount, currency)}</strong>
                </div>
                <div className="row-actions">
                  <button className="text-button" onClick={() => onStartEdit(expense.id)} type="button">
                    {t('common.edit')}
                  </button>
                  <button
                    className="text-button text-button--danger"
                    disabled={pendingAction === `expense-delete:${expense.id}`}
                    onClick={() => void onDelete(expense.id)}
                    type="button"
                  >
                    {t('common.delete')}
                  </button>
                </div>
              </article>
            ),
          )}
        </div>
      )}
    </article>
  )
}
