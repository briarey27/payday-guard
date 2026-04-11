import { incomeRecurrenceOptions, incomeStatusOptions } from '@/features/settings/options'
import type { IncomeCreateCardProps } from '@/features/settings/settings-screen.types'

export function IncomeCreateCard({ defaultDate, onSubmit, pendingAction }: IncomeCreateCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Income</p>
      <h3>Add a paycheck or other income</h3>
      <form className="inline-form" onSubmit={(event) => void onSubmit(event)}>
        <label className="field field--full">
          <span>Title</span>
          <input defaultValue="Primary paycheck" name="title" placeholder="Primary paycheck" type="text" />
        </label>
        <label className="field">
          <span>Amount</span>
          <input defaultValue="0" min="0.01" name="amount" step="0.01" type="number" />
        </label>
        <label className="field">
          <span>Date</span>
          <input defaultValue={defaultDate} name="date" type="date" />
        </label>
        <label className="field">
          <span>Status</span>
          <select defaultValue="planned" name="status">
            {incomeStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Recurrence</span>
          <select defaultValue="none" name="recurrence">
            {incomeRecurrenceOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="form-actions">
          <button className="action-button" disabled={pendingAction === 'income-create'} type="submit">
            {pendingAction === 'income-create' ? 'Saving...' : 'Save income'}
          </button>
        </div>
      </form>
    </article>
  )
}
