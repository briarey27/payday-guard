import type { ExpenseManagerCardProps } from '@/features/settings/settings-screen.types'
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
  return (
    <article className="card">
      <p className="eyebrow">Manage expenses</p>
      <h3>Latest logged expenses</h3>
      {expenses.length === 0 ? (
        <p>No expenses logged yet.</p>
      ) : (
        <div className="entry-list">
          {expenses.map((expense) =>
            editingExpenseId === expense.id ? (
              <form className="entry-editor" key={expense.id} onSubmit={(event) => void onUpdateSubmit(event, expense.id)}>
                <label className="field">
                  <span>Amount</span>
                  <input defaultValue={expense.amount} min="0.01" name="amount" step="0.01" type="number" />
                </label>
                <label className="field">
                  <span>Date</span>
                  <input defaultValue={expense.date} name="date" type="date" />
                </label>
                <label className="field">
                  <span>Category</span>
                  <select defaultValue={expense.categoryId} name="categoryId">
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field field--full">
                  <span>Note</span>
                  <input defaultValue={expense.note ?? ''} name="note" placeholder="Optional note" type="text" />
                </label>
                <div className="form-actions">
                  <button className="action-button" disabled={pendingAction === `expense-update:${expense.id}`} type="submit">
                    {pendingAction === `expense-update:${expense.id}` ? 'Saving...' : 'Save'}
                  </button>
                  <button className="ghost-button" onClick={onCancelEdit} type="button">
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <article className="entry-card" key={expense.id}>
                <div className="entry-card__header">
                  <div>
                    <strong>{categoryLookup.get(expense.categoryId) ?? 'Unknown category'}</strong>
                    <p className="muted-copy">
                      {expense.date}
                      {expense.note ? ` · ${expense.note}` : ''}
                    </p>
                  </div>
                  <strong>{formatCurrency(expense.amount, currency)}</strong>
                </div>
                <div className="row-actions">
                  <button className="text-button" onClick={() => onStartEdit(expense.id)} type="button">
                    Edit
                  </button>
                  <button
                    className="text-button text-button--danger"
                    disabled={pendingAction === `expense-delete:${expense.id}`}
                    onClick={() => void onDelete(expense.id)}
                    type="button"
                  >
                    Delete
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
