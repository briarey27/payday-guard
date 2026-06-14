import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'

import styles from '../TodayScreen.module.css'

interface TodaySetupFormProps {
  actionErrorMessage: TodayScreenController['actionErrorMessage']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
  notice: TodayScreenController['notice']
  setupForm: TodayScreenController['setupForm']
}

export function TodaySetupForm({
  actionErrorMessage,
  i18n,
  isSaving,
  notice,
  setupForm,
}: TodaySetupFormProps) {
  const { localizeMessage, t } = i18n

  return (
    <form className={`card ${styles.formGrid}`} onSubmit={setupForm.submit}>
      <label>
        {t('today.setup.currentBalance')}
        <input value={setupForm.balance} inputMode="decimal" onChange={(event) => setupForm.setBalance(event.target.value)} />
      </label>
      <label>
        {t('today.setup.incomeAmount')}
        <input value={setupForm.incomeAmount} inputMode="decimal" onChange={(event) => setupForm.setIncomeAmount(event.target.value)} />
      </label>
      <label>
        {t('today.setup.incomeDate')}
        <input type="date" value={setupForm.incomeDate} onChange={(event) => setupForm.setIncomeDate(event.target.value)} />
      </label>
      <label>
        {t('today.setup.paymentTitle')}
        <input value={setupForm.paymentTitle} onChange={(event) => setupForm.setPaymentTitle(event.target.value)} />
      </label>
      <label>
        {t('today.setup.paymentAmount')}
        <input value={setupForm.paymentAmount} inputMode="decimal" onChange={(event) => setupForm.setPaymentAmount(event.target.value)} />
      </label>
      <label>
        {t('today.setup.paymentDate')}
        <input type="date" value={setupForm.paymentDate} onChange={(event) => setupForm.setPaymentDate(event.target.value)} />
      </label>
      <label>
        {t('today.setup.reserveTitle')}
        <input value={setupForm.reserveTitle} onChange={(event) => setupForm.setReserveTitle(event.target.value)} />
      </label>
      <label>
        {t('today.setup.reserveAmount')}
        <input value={setupForm.reserveAmount} inputMode="decimal" onChange={(event) => setupForm.setReserveAmount(event.target.value)} />
      </label>
      <label>
        {t('today.setup.reserveDate')}
        <input type="date" value={setupForm.reserveDate} onChange={(event) => setupForm.setReserveDate(event.target.value)} />
      </label>
      <button className="action-button" disabled={isSaving} type="submit">
        {isSaving ? t('common.saving') : t('today.setup.save')}
      </button>
      {notice ? <p className="notice notice--warning">{notice}</p> : null}
      {actionErrorMessage ? <p className="form-error">{localizeMessage(actionErrorMessage)}</p> : null}
    </form>
  )
}
