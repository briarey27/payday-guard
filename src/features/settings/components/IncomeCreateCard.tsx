import { getIncomeRecurrenceOptions, getIncomeStatusOptions } from '@/features/settings/options'
import type { IncomeCreateCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

export function IncomeCreateCard({ defaultDate, onSubmit, pendingAction }: IncomeCreateCardProps) {
  const { t } = useI18n()
  const incomeStatusOptions = getIncomeStatusOptions(t)
  const incomeRecurrenceOptions = getIncomeRecurrenceOptions(t)

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.income.eyebrow')}</p>
      <h3>{t('settings.income.title')}</h3>
      <form className="inline-form" onSubmit={(event) => void onSubmit(event)}>
        <label className="field field--full">
          <span>{t('fields.title')}</span>
          <input defaultValue={t('default.incomeTitle')} name="title" placeholder={t('default.incomeTitle')} type="text" />
        </label>
        <label className="field">
          <span>{t('form.amount')}</span>
          <input defaultValue="0" min="0.01" name="amount" step="0.01" type="number" />
        </label>
        <label className="field">
          <span>{t('fields.date')}</span>
          <input defaultValue={defaultDate} name="date" type="date" />
        </label>
        <label className="field">
          <span>{t('fields.status')}</span>
          <select defaultValue="planned" name="status">
            {incomeStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('fields.recurrence')}</span>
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
            {pendingAction === 'income-create' ? t('common.saving') : t('settings.income.save')}
          </button>
        </div>
      </form>
    </article>
  )
}
