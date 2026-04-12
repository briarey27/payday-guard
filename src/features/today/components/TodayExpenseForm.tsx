import type { FormEvent } from 'react'

import type { Category } from '@/domain/types'
import { useI18n } from '@/shared/i18n/useI18n'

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
  const { t, translateCategoryName } = useI18n()

  return (
    <form className="inline-form" onSubmit={(event) => void onSubmit(event)}>
      <label className="field">
        <span>{t('form.amount')}</span>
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
        <span>{t('form.category')}</span>
        <select onChange={(event) => onCategoryChange(event.target.value)} value={resolvedCategoryId}>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {translateCategoryName(category)}
            </option>
          ))}
        </select>
      </label>
      <label className="field field--full">
        <span>{t('form.note')}</span>
        <input onChange={(event) => onNoteChange(event.target.value)} placeholder={t('form.noteOptional')} type="text" value={note} />
      </label>
      {errorMessage ? <p className="form-message form-message--error">{errorMessage}</p> : null}
      <div className="form-actions">
        <button className="action-button" disabled={isSavingExpense} type="submit">
          {isSavingExpense ? t('common.saving') : t('form.saveExpense')}
        </button>
      </div>
    </form>
  )
}
