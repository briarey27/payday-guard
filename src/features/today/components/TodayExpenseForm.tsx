import type { FormEvent } from 'react'

import type { TodayQuickCategoryOption } from '@/features/today/today-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

interface TodayExpenseFormProps {
  categories: TodayQuickCategoryOption[]
  errorMessage: string | null
  isSavingExpense: boolean
  onAmountChange: (value: string) => void
  onCategoryChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  selectedCategoryId: string
  value: string
}

function CategoryIcon({ icon }: Pick<TodayQuickCategoryOption, 'icon'>) {
  switch (icon) {
    case 'food':
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M7 3v8M10 3v8M7 7h3M14 3v18M18 3c1.7 2 2.5 4 2.5 6S19.7 13 18 15V3Z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      )
    case 'transport':
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M5 15V9l2-3h10l2 3v6M7 15h10M8 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM16 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      )
    case 'fun':
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="m12 3 2.6 5.3 5.9.9-4.2 4.1 1 5.7-5.3-2.8-5.3 2.8 1-5.7L3.5 9.2l5.9-.9L12 3Z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      )
    case 'important':
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 3 5 6v5c0 4.4 2.7 7.7 7 10 4.3-2.3 7-5.6 7-10V6l-7-3Z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      )
    case 'other':
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M6 12h.01M12 12h.01M18 12h.01" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
        </svg>
      )
  }
}

export function TodayExpenseForm({
  categories,
  errorMessage,
  isSavingExpense,
  onAmountChange,
  onCategoryChange,
  onSubmit,
  selectedCategoryId,
  value,
}: TodayExpenseFormProps) {
  const { t } = useI18n()

  return (
    <form className="quick-sheet-form" onSubmit={(event) => void onSubmit(event)}>
      <label className="sheet-amount-field">
        <span className="sr-only">{t('form.amount')}</span>
        <input
          aria-label={t('form.amount')}
          autoFocus
          className="sheet-amount-input"
          enterKeyHint="done"
          inputMode="decimal"
          min="0.01"
          onChange={(event) => onAmountChange(event.target.value)}
          placeholder="0"
          step="0.01"
          type="number"
          value={value}
        />
      </label>

      <div className="quick-category-grid" role="group">
        {categories.map((category) => {
          const isActive = selectedCategoryId === category.id

          return (
            <button
              className={isActive ? 'quick-category quick-category--active' : 'quick-category'}
              key={category.id}
              onClick={() => onCategoryChange(isActive ? '' : category.id)}
              type="button"
            >
              <span className="quick-category__icon">
                <CategoryIcon icon={category.icon} />
              </span>
              <span className="quick-category__label">{category.label}</span>
            </button>
          )
        })}
      </div>

      {errorMessage ? <p className="form-message form-message--error">{errorMessage}</p> : null}
      <div className="sheet-actions">
        <button className="action-button" disabled={isSavingExpense} type="submit">
          {isSavingExpense ? t('common.saving') : t('form.saveExpense')}
        </button>
      </div>
    </form>
  )
}
