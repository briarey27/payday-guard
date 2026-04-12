import {
  getObligationPriorityOptions,
  getObligationRecurrenceOptions,
  getObligationTypeOptions,
} from '@/features/settings/options'
import type { ObligationCreateCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

export function ObligationCreateCard({
  defaultDate,
  onSubmit,
  pendingAction,
}: ObligationCreateCardProps) {
  const { t } = useI18n()
  const obligationTypeOptions = getObligationTypeOptions(t)
  const obligationPriorityOptions = getObligationPriorityOptions(t)
  const obligationRecurrenceOptions = getObligationRecurrenceOptions(t)

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.obligation.eyebrow')}</p>
      <h3>{t('settings.obligation.title')}</h3>
      <form className="inline-form" onSubmit={(event) => void onSubmit(event)}>
        <label className="field field--full">
          <span>{t('fields.title')}</span>
          <input defaultValue={t('default.obligationTitle')} name="title" placeholder={t('default.obligationTitle')} type="text" />
        </label>
        <label className="field">
          <span>{t('form.amount')}</span>
          <input defaultValue="0" min="0.01" name="amount" step="0.01" type="number" />
        </label>
        <label className="field">
          <span>{t('fields.dueDate')}</span>
          <input defaultValue={defaultDate} name="dueDate" type="date" />
        </label>
        <label className="field">
          <span>{t('fields.type')}</span>
          <select defaultValue="rent" name="type">
            {obligationTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('fields.priority')}</span>
          <select defaultValue="high" name="priority">
            {obligationPriorityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('fields.recurrence')}</span>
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
            {pendingAction === 'obligation-create' ? t('common.saving') : t('settings.obligation.save')}
          </button>
        </div>
      </form>
    </article>
  )
}
