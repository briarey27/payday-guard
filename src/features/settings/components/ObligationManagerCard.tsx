import {
  getObligationPriorityOptions,
  getObligationRecurrenceOptions,
  getObligationTypeOptions,
} from '@/features/settings/options'
import type { ObligationManagerCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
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
  const { t } = useI18n()
  const obligationTypeOptions = getObligationTypeOptions(t)
  const obligationPriorityOptions = getObligationPriorityOptions(t)
  const obligationRecurrenceOptions = getObligationRecurrenceOptions(t)

  function getObligationDateCopy(dueDate: string | undefined, dayOfMonth: number | undefined) {
    if (dueDate) {
      return formatDateForDisplay(dueDate)
    }

    if (typeof dayOfMonth === 'number') {
      return `${dayOfMonth} ${t('fields.dayOfMonth').toLowerCase()}`
    }

    return t('common.noneYet')
  }

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.obligation.manageEyebrow')}</p>
      <h3>{t('settings.obligation.manageTitle')}</h3>
      {obligations.length === 0 ? (
        <p>{t('settings.obligation.empty')}</p>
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
                  <span>{t('fields.title')}</span>
                  <input defaultValue={obligation.title} name="title" type="text" />
                </label>
                <label className="field">
                  <span>{t('form.amount')}</span>
                  <input defaultValue={obligation.amount} min="0.01" name="amount" step="0.01" type="number" />
                </label>
                <label className="field">
                  <span>{t('fields.dueDate')}</span>
                  <input defaultValue={obligation.dueDate ?? ''} name="dueDate" type="date" />
                </label>
                <label className="field">
                  <span>{t('fields.type')}</span>
                  <select defaultValue={obligation.type} name="type">
                    {obligationTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>{t('fields.priority')}</span>
                  <select defaultValue={obligation.priority} name="priority">
                    {obligationPriorityOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>{t('fields.recurrence')}</span>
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
                    {pendingAction === `obligation-update:${obligation.id}` ? t('common.saving') : t('common.save')}
                  </button>
                  <button className="ghost-button" onClick={onCancelEdit} type="button">
                    {t('common.cancel')}
                  </button>
                </div>
              </form>
            ) : (
              <article className="entry-card" key={obligation.id}>
                <div className="entry-card__header">
                  <div>
                    <strong>{obligation.title}</strong>
                    <p className="muted-copy">
                      {getObligationDateCopy(obligation.dueDate, obligation.dayOfMonth)} · {t(`enum.obligationType.${obligation.type}`)} · {t(`enum.obligationPriority.${obligation.priority}`)}
                    </p>
                  </div>
                  <strong>{formatCurrency(obligation.amount, currency)}</strong>
                </div>
                <div className="row-actions">
                  <button className="text-button" onClick={() => onStartEdit(obligation.id)} type="button">
                    {t('common.edit')}
                  </button>
                  <button
                    className="text-button text-button--danger"
                    disabled={pendingAction === `obligation-delete:${obligation.id}`}
                    onClick={() => void onDelete(obligation.id)}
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
