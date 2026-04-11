import {
  obligationPriorityOptions,
  obligationRecurrenceOptions,
  obligationTypeOptions,
} from '@/features/settings/options'
import type { ObligationManagerCardProps } from '@/features/settings/settings-screen.types'
import { formatCurrency } from '@/shared/lib/format'

export function ObligationManagerCard({
  editingObligationId,
  obligations,
  onCancelEdit,
  onDelete,
  onStartEdit,
  onUpdateSubmit,
  pendingAction,
  currency,
}: ObligationManagerCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Manage obligations</p>
      <h3>Upcoming mandatory payments</h3>
      {obligations.length === 0 ? (
        <p>No obligations recorded yet.</p>
      ) : (
        <div className="entry-list">
          {obligations.map((obligation) =>
            editingObligationId === obligation.id ? (
              <form
                className="entry-editor"
                key={obligation.id}
                onSubmit={(event) => void onUpdateSubmit(event, obligation.id)}
              >
                <label className="field field--full">
                  <span>Title</span>
                  <input defaultValue={obligation.title} name="title" type="text" />
                </label>
                <label className="field">
                  <span>Amount</span>
                  <input defaultValue={obligation.amount} min="0.01" name="amount" step="0.01" type="number" />
                </label>
                <label className="field">
                  <span>Due date</span>
                  <input defaultValue={obligation.dueDate} name="dueDate" type="date" />
                </label>
                <label className="field">
                  <span>Type</span>
                  <select defaultValue={obligation.type} name="type">
                    {obligationTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Priority</span>
                  <select defaultValue={obligation.priority} name="priority">
                    {obligationPriorityOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Recurrence</span>
                  <select defaultValue={obligation.recurrence} name="recurrence">
                    {obligationRecurrenceOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="form-actions">
                  <button
                    className="action-button"
                    disabled={pendingAction === `obligation-update:${obligation.id}`}
                    type="submit"
                  >
                    {pendingAction === `obligation-update:${obligation.id}` ? 'Saving...' : 'Save'}
                  </button>
                  <button className="ghost-button" onClick={onCancelEdit} type="button">
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <article className="entry-card" key={obligation.id}>
                <div className="entry-card__header">
                  <div>
                    <strong>{obligation.title}</strong>
                    <p className="muted-copy">
                      {obligation.dueDate} · {obligation.type} · {obligation.priority}
                    </p>
                  </div>
                  <strong>{formatCurrency(obligation.amount, currency)}</strong>
                </div>
                <div className="row-actions">
                  <button className="text-button" onClick={() => onStartEdit(obligation.id)} type="button">
                    Edit
                  </button>
                  <button
                    className="text-button text-button--danger"
                    disabled={pendingAction === `obligation-delete:${obligation.id}`}
                    onClick={() => void onDelete(obligation.id)}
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
