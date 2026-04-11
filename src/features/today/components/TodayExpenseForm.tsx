import type { FormEvent } from 'react'

import type { Category } from '@/domain/types'

interface TodayExpenseFormProps {
  categories: Category[]
  errorMessage: string | null
  isSavingExpense: boolean
  note: string
  onAmountChange: (value: string) => void
  onCategoryChange: (value: string) => void
  onNoteChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  resolvedCategoryId: string
  value: string
}

export function TodayExpenseForm({
  categories,
  errorMessage,
  isSavingExpense,
  note,
  onAmountChange,
  onCategoryChange,
  onNoteChange,
  onSubmit,
  resolvedCategoryId,
  value,
}: TodayExpenseFormProps) {
  return (
    <form className="inline-form" onSubmit={(event) => void onSubmit(event)}>
      <label className="field">
        <span>Amount</span>
        <input
          inputMode="decimal"
          min="0.01"
          onChange={(event) => onAmountChange(event.target.value)}
          placeholder="0.00"
          step="0.01"
          type="number"
          value={value}
        />
      </label>
      <label className="field">
        <span>Category</span>
        <select onChange={(event) => onCategoryChange(event.target.value)} value={resolvedCategoryId}>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field field--full">
        <span>Note</span>
        <input onChange={(event) => onNoteChange(event.target.value)} placeholder="Optional note" type="text" value={note} />
      </label>
      {errorMessage ? <p className="form-message form-message--error">{errorMessage}</p> : null}
      <div className="form-actions">
        <button className="action-button" disabled={isSavingExpense} type="submit">
          {isSavingExpense ? 'Saving...' : 'Save expense'}
        </button>
      </div>
    </form>
  )
}
