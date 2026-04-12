import type { FormEvent } from 'react'

import { useI18n } from '@/shared/i18n/useI18n'

interface TodayIncomeFormProps {
  errorMessage: string | null
  isSavingIncome: boolean
  onAmountChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  value: string
}

export function TodayIncomeForm({
  errorMessage,
  isSavingIncome,
  onAmountChange,
  onSubmit,
  value,
}: TodayIncomeFormProps) {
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
      {errorMessage ? <p className="form-message form-message--error">{errorMessage}</p> : null}
      <div className="sheet-actions">
        <button className="action-button" disabled={isSavingIncome} type="submit">
          {isSavingIncome ? t('common.saving') : t('common.save')}
        </button>
      </div>
    </form>
  )
}
