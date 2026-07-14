import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface AffordabilityFormProps {
  affordabilityResult: TodayScreenController['affordabilityResult']
  i18n: TodayScreenController['i18n']
  isCheckingAffordability: boolean
  purchaseForm: TodayScreenController['purchaseForm']
}

export function AffordabilityForm({
  affordabilityResult,
  i18n,
  isCheckingAffordability,
  purchaseForm,
}: AffordabilityFormProps) {
  const { intlLocale, localizeMessage, t } = i18n

  return (
    <form className={`card ${styles.formGrid}`} onSubmit={purchaseForm.submit}>
      <Eyebrow>{t('today.affordability.eyebrow')}</Eyebrow>
      <h3>{t('today.affordability.title')}</h3>
      <TextInput label={t('today.affordability.amount')} value={purchaseForm.amount} inputMode="decimal" onChange={(event) => purchaseForm.setAmount(event.target.value)} />
      <Button disabled={isCheckingAffordability} type="submit">
        {isCheckingAffordability ? t('common.checking') : t('form.runCheck')}
      </Button>
      {affordabilityResult ? (
        <div className={`notice notice--${affordabilityResult.isTechnicallyAffordable ? 'safe' : 'danger'}`}>
          <strong>{affordabilityResult.isTechnicallyAffordable ? t('today.affordability.technicallyAffordable') : t('today.affordability.notAffordable')}</strong>
          <p>{localizeMessage(affordabilityResult.message)}</p>
          <p>{t('today.affordability.newLimit', { amount: formatAmount(affordabilityResult.dailyLimitAfterPurchase, intlLocale) })}</p>
          {affordabilityResult.isPracticallyDangerous ? <p>{t('today.affordability.practicalWarning')}</p> : null}
          <Button variant="ghost" onClick={() => void purchaseForm.savePurchase()}>{t('today.affordability.saveAsExpense')}</Button>
        </div>
      ) : null}
    </form>
  )
}
