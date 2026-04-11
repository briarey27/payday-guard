import { incomeRecurrenceOptions, incomeStatusOptions } from '@/features/settings/options'
import type { IncomeManagerCardProps } from '@/features/settings/settings-screen.types'
import { formatCurrency } from '@/shared/lib/format'

export function IncomeManagerCard({
  editingIncomeId,
  incomes,
  onCancelEdit,
  onDelete,
  onStartEdit,
  onUpdateSubmit,
  pendingAction,
  currency,
}: IncomeManagerCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Manage incomes</p>
      <h3>Latest income entries</h3>
      {incomes.length === 0 ? (
        <p>No income entries yet.</p>
      ) : (
        <div className="entry-list">
          {incomes.map((income) =>
            editingIncomeId === income.id ? (
              <form className="entry-editor" key={income.id} onSubmit={(event) => void onUpdateSubmit(event, income.id)}>
                <label className="field field--full">
                  <span>Title</span>
                  <input defaultValue={income.title} name="title" type="text" />
                </label>
                <label className="field">
                  <span>Amount</span>
                  <input defaultValue={income.amount} min="0.01" name="amount" step="0.01" type="number" />
                </label>
                <label className="field">
                  <span>Date</span>
                  <input defaultValue={income.date} name="date" type="date" />
                </label>
                <label className="field">
                  <span>Status</span>
                  <select defaultValue={income.status} name="status">
                    {incomeStatusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Recurrence</span>
                  <select defaultValue={income.recurrence} name="recurrence">
                    {incomeRecurrenceOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="form-actions">
                  <button className="action-button" disabled={pendingAction === `income-update:${income.id}`} type="submit">
                    {pendingAction === `income-update:${income.id}` ? 'Saving...' : 'Save'}
                  </button>
                  <button className="ghost-button" onClick={onCancelEdit} type="button">
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <article className="entry-card" key={income.id}>
                <div className="entry-card__header">
                  <div>
                    <strong>{income.title}</strong>
                    <p className="muted-copy">
                      {income.date} · {income.status} · {income.recurrence}
                    </p>
                  </div>
                  <strong>{formatCurrency(income.amount, currency)}</strong>
                </div>
                <div className="row-actions">
                  <button className="text-button" onClick={() => onStartEdit(income.id)} type="button">
                    Edit
                  </button>
                  <button
                    className="text-button text-button--danger"
                    disabled={pendingAction === `income-delete:${income.id}`}
                    onClick={() => void onDelete(income.id)}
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
