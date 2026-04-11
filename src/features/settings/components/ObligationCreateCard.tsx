import {
  obligationPriorityOptions,
  obligationRecurrenceOptions,
  obligationTypeOptions,
} from '@/features/settings/options'
import type { ObligationCreateCardProps } from '@/features/settings/settings-screen.types'

export function ObligationCreateCard({
  defaultDate,
  onSubmit,
  pendingAction,
}: ObligationCreateCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Obligation</p>
      <h3>Add a mandatory payment</h3>
      <form className="inline-form" onSubmit={(event) => void onSubmit(event)}>
        <label className="field field--full">
          <span>Title</span>
          <input defaultValue="Rent" name="title" placeholder="Rent" type="text" />
        </label>
        <label className="field">
          <span>Amount</span>
          <input defaultValue="0" min="0.01" name="amount" step="0.01" type="number" />
        </label>
        <label className="field">
          <span>Due date</span>
          <input defaultValue={defaultDate} name="dueDate" type="date" />
        </label>
        <label className="field">
          <span>Type</span>
          <select defaultValue="rent" name="type">
            {obligationTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Priority</span>
          <select defaultValue="high" name="priority">
            {obligationPriorityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Recurrence</span>
          <select defaultValue="none" name="recurrence">
            {obligationRecurrenceOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="form-actions">
          <button className="action-button" disabled={pendingAction === 'obligation-create'} type="submit">
            {pendingAction === 'obligation-create' ? 'Saving...' : 'Save obligation'}
          </button>
        </div>
      </form>
    </article>
  )
}
