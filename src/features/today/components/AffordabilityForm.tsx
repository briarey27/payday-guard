import { useState } from 'react'

import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'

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
  const [isOpen, setIsOpen] = useState(false)

  async function savePurchase() {
    await purchaseForm.savePurchase()
    setIsOpen(false)
  }

  return (
    <section>
      <button className={styles.affordabilityTrigger} type="button" onClick={() => setIsOpen(true)}>
        <span>
          <strong>{t('today.affordability.title')}</strong>
          <small>{t('today.affordability.triggerHint')}</small>
        </span>
        <span aria-hidden="true" className={styles.affordabilityQuestion}>?</span>
      </button>

      <BottomSheetModal
        closeLabel={t('today.affordability.close')}
        open={isOpen}
        title={t('today.affordability.title')}
        onOpenChange={setIsOpen}
      >
        <form className={styles.affordabilitySheet} onSubmit={purchaseForm.submit}>
          <TextInput
            className={styles.purchaseAmountField}
            inputClassName={styles.purchaseAmountInput}
            inputMode="decimal"
            label={t('today.affordability.amount')}
            value={purchaseForm.amount}
            onChange={(event) => purchaseForm.setAmount(event.target.value)}
          />

          {affordabilityResult ? (
            <>
              <section
                aria-live="polite"
                className={`${styles.purchaseResult} ${affordabilityResult.isTechnicallyAffordable ? styles.purchaseResultSafe : styles.purchaseResultDanger}`}
                role="status"
              >
                <div>
                  <strong className={styles.purchaseResultState}>
                    <span aria-hidden="true" />
                    {affordabilityResult.isTechnicallyAffordable
                      ? t('today.affordability.yes')
                      : t('today.affordability.no')}
                  </strong>
                  <p className="sr-only">{localizeMessage(affordabilityResult.message)}</p>
                </div>
                <div className={styles.purchaseNewLimit}>
                  <span>{t('today.affordability.newLimitLabel')}</span>
                  <strong>{formatAmount(affordabilityResult.dailyLimitAfterPurchase, intlLocale)}</strong>
                </div>
              </section>

              <dl className={styles.purchaseDetails}>
                <div>
                  <dt>{t('today.affordability.balanceAfter')}</dt>
                  <dd>{formatAmount(affordabilityResult.snapshot.currentBalance, intlLocale)}</dd>
                </div>
                <div>
                  <dt>{t('today.affordability.firstRisk')}</dt>
                  <dd>
                    {affordabilityResult.firstNegativeDate
                      ? formatDateForDisplay(affordabilityResult.firstNegativeDate, intlLocale)
                      : t('common.none')}
                  </dd>
                </div>
              </dl>

              <Button className={styles.purchaseBackButton} fullWidth variant="secondary" onClick={() => setIsOpen(false)}>
                {t('today.affordability.backToLimit')}
              </Button>
              <Button className={styles.purchaseSaveButton} fullWidth onClick={() => void savePurchase()}>
                {t('today.affordability.saveAsExpense')}
              </Button>
              <p className={styles.simulationNote}>{t('today.affordability.simulationNote')}</p>
            </>
          ) : (
            <Button className={styles.purchaseCheckButton} disabled={isCheckingAffordability} fullWidth type="submit">
              {isCheckingAffordability ? t('common.checking') : t('form.runCheck')}
            </Button>
          )}
        </form>
      </BottomSheetModal>
    </section>
  )
}
