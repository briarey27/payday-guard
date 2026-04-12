import { getIncomeRecurrenceOptions, getIncomeStatusOptions } from '@/features/settings/options'
import type { IncomeManagerCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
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
  const { t } = useI18n()
  const incomeStatusOptions = getIncomeStatusOptions(t)
  const incomeRecurrenceOptions = getIncomeRecurrenceOptions(t)

  function getIncomeDateCopy(date: string | undefined, dayOfMonth: number | undefined) {
    if (date) {
      return formatDateForDisplay(date)
    }

    if (typeof dayOfMonth === 'number') {
      return `${dayOfMonth} ${t('fields.dayOfMonth').toLowerCase()}`
    }

    return t('common.noneYet')
  }

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.income.manageEyebrow')}</p>
      <h3>{t('settings.income.manageTitle')}</h3>
      {incomes.length === 0 ? (
        <p>{t('settings.income.empty')}</p>
      ) : (
        <div className="entry-list">
          {incomes.map((income) =>
            editingIncomeId === income.id ? (
              <form className="entry-editor" key={income.id} onSubmit={(event) => void onUpdateSubmit(event, income.id)}>
                <label className="field field--full">
                  <span>{t('fields.title')}</span>
                  <input defaultValue={income.title} name="title" type="text" />
                </label>
                <label className="field">
                  <span>{t('form.amount')}</span>
                  <input defaultValue={income.amount} min="0.01" name="amount" step="0.01" type="number" />
                </label>
                <label className="field">
                  <span>{t('fields.date')}</span>
                  <input defaultValue={income.date ?? ''} name="date" type="date" />
                </label>
                <label className="field">
                  <span>{t('fields.status')}</span>
                  <select defaultValue={income.status} name="status">
                    {incomeStatusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>{t('fields.recurrence')}</span>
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
                    {pendingAction === `income-update:${income.id}` ? t('common.saving') : t('common.save')}
                  </button>
                  <button className="ghost-button" onClick={onCancelEdit} type="button">
                    {t('common.cancel')}
                  </button>
                </div>
              </form>
            ) : (
              <article className="entry-card" key={income.id}>
                <div className="entry-card__header">
                  <div>
                    <strong>{income.title}</strong>
                    <p className="muted-copy">
                      {getIncomeDateCopy(income.date, income.dayOfMonth)} · {t(`enum.incomeStatus.${income.status}`)} · {t(`enum.recurrence.${income.recurrence}`)}
                    </p>
                  </div>
                  <strong>{formatCurrency(income.amount, currency)}</strong>
                </div>
                <div className="row-actions">
                  <button className="text-button" onClick={() => onStartEdit(income.id)} type="button">
                    {t('common.edit')}
                  </button>
                  <button
                    className="text-button text-button--danger"
                    disabled={pendingAction === `income-delete:${income.id}`}
                    onClick={() => void onDelete(income.id)}
                    type="button"
                  >
                    {t('common.delete')}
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
