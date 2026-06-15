import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'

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
      <TextInput label={t('today.setup.currentBalance')} value={setupForm.balance} inputMode="decimal" onChange={(event) => setupForm.setBalance(event.target.value)} />
      <TextInput label={t('today.setup.incomeAmount')} value={setupForm.incomeAmount} inputMode="decimal" onChange={(event) => setupForm.setIncomeAmount(event.target.value)} />
      <TextInput label={t('today.setup.incomeDate')} type="date" value={setupForm.incomeDate} onChange={(event) => setupForm.setIncomeDate(event.target.value)} />
      <TextInput label={t('today.setup.paymentTitle')} value={setupForm.paymentTitle} onChange={(event) => setupForm.setPaymentTitle(event.target.value)} />
      <TextInput label={t('today.setup.paymentAmount')} value={setupForm.paymentAmount} inputMode="decimal" onChange={(event) => setupForm.setPaymentAmount(event.target.value)} />
      <TextInput label={t('today.setup.paymentDate')} type="date" value={setupForm.paymentDate} onChange={(event) => setupForm.setPaymentDate(event.target.value)} />
      <TextInput label={t('today.setup.reserveTitle')} value={setupForm.reserveTitle} onChange={(event) => setupForm.setReserveTitle(event.target.value)} />
      <TextInput label={t('today.setup.reserveAmount')} value={setupForm.reserveAmount} inputMode="decimal" onChange={(event) => setupForm.setReserveAmount(event.target.value)} />
      <TextInput label={t('today.setup.reserveDate')} type="date" value={setupForm.reserveDate} onChange={(event) => setupForm.setReserveDate(event.target.value)} />
      <Button disabled={isSaving} type="submit">
        {isSaving ? t('common.saving') : t('today.setup.save')}
      </Button>
      {notice ? <p className="notice notice--warning">{notice}</p> : null}
      {actionErrorMessage ? <p className="form-error">{localizeMessage(actionErrorMessage)}</p> : null}
    </form>
  )
}
