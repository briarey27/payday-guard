import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'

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
      <p className="eyebrow">{t('today.affordability.eyebrow')}</p>
      <h3>{t('today.affordability.title')}</h3>
      <input value={purchaseForm.amount} inputMode="decimal" onChange={(event) => purchaseForm.setAmount(event.target.value)} />
      <button className="action-button" disabled={isCheckingAffordability} type="submit">
        {isCheckingAffordability ? t('common.checking') : t('form.runCheck')}
      </button>
      {affordabilityResult ? (
        <div className={`notice notice--${affordabilityResult.isTechnicallyAffordable ? 'safe' : 'danger'}`}>
          <strong>{affordabilityResult.isTechnicallyAffordable ? t('today.affordability.technicallyAffordable') : t('today.affordability.notAffordable')}</strong>
          <p>{localizeMessage(affordabilityResult.message)}</p>
          <p>{t('today.affordability.newLimit', { amount: formatAmount(affordabilityResult.dailyLimitAfterPurchase, intlLocale) })}</p>
          {affordabilityResult.isPracticallyDangerous ? <p>{t('today.affordability.practicalWarning')}</p> : null}
          <button className="ghost-button" onClick={() => void purchaseForm.savePurchase()} type="button">{t('today.affordability.saveAsExpense')}</button>
        </div>
      ) : null}
    </form>
  )
}
