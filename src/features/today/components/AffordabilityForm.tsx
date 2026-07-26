import { useState } from 'react'

import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { Badge } from '@/shared/ui/Badge'
import { Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { Typography } from '@/shared/ui/Typography'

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
    <section className={styles.compactAction}>
      <Button fullWidth size="sm" variant="accent" onClick={() => setIsOpen(true)}>
        <Typography as="span" size="caption" weight="semibold">
          {t('today.affordability.title')}
        </Typography>
      </Button>

      <BottomSheetModal
        closeLabel={t('today.affordability.close')}
        open={isOpen}
        title={t('today.affordability.title')}
        onAfterClose={purchaseForm.reset}
        onOpenChange={setIsOpen}
      >
        <form className={styles.affordabilitySheet} onSubmit={purchaseForm.submit}>
          <TextInput
            aria-invalid={purchaseForm.amountInvalid || undefined}
            className={styles.purchaseAmountField}
            inputMode="decimal"
            label={t('today.affordability.amount')}
            variant="amount"
            value={purchaseForm.amount}
            onChange={(event) => purchaseForm.setAmount(event.target.value)}
            onFocus={(event) => {
              if (event.currentTarget.value === '0') {
                event.currentTarget.select()
              }
            }}
          />

          {affordabilityResult ? (
            <>
              <Surface
                as="section"
                aria-live="polite"
                className={styles.purchaseResult}
                radius="lg"
                tone={affordabilityResult.isTechnicallyAffordable ? 'success' : 'danger'}
              >
                <div>
                  <Badge dot size="sm" tone={affordabilityResult.isTechnicallyAffordable ? 'success' : 'danger'}>
                    <Typography as="span" className={styles.inheritText} size="caption" weight="semibold">
                      {affordabilityResult.isTechnicallyAffordable
                        ? t('today.affordability.yes')
                        : t('today.affordability.no')}
                    </Typography>
                  </Badge>
                  <Typography visuallyHidden>{localizeMessage(affordabilityResult.message)}</Typography>
                </div>
                <div className={styles.purchaseNewLimit}>
                  <Typography as="span" size="caption" tone="muted">{t('today.affordability.newLimitLabel')}</Typography>
                  <Typography as="strong" numeric size="title" weight="bold">
                    {formatAmount(affordabilityResult.dailyLimitAfterPurchase, intlLocale)}
                  </Typography>
                </div>
              </Surface>

              <dl className={styles.purchaseDetails}>
                <div>
                  <Typography as="dt" size="caption" tone="muted">{t('today.affordability.balanceAfter')}</Typography>
                  <Typography as="dd" numeric weight="semibold">{formatAmount(affordabilityResult.snapshot.currentBalance, intlLocale)}</Typography>
                </div>
                <div>
                  <Typography as="dt" size="caption" tone="muted">{t('today.affordability.firstRisk')}</Typography>
                  <Typography as="dd" numeric tone="success" weight="semibold">
                    {affordabilityResult.firstNegativeDate
                      ? formatDateForDisplay(affordabilityResult.firstNegativeDate, intlLocale)
                      : t('common.none')}
                  </Typography>
                </div>
              </dl>

              <Button fullWidth size="lg" variant="accent" onClick={() => setIsOpen(false)}>
                <Typography as="span" className={styles.inheritText} weight="semibold">{t('today.affordability.backToLimit')}</Typography>
              </Button>
              <Button fullWidth size="lg" onClick={() => void savePurchase()}>
                <Typography as="span" size="body" tone="inverse" weight="semibold">{t('today.affordability.saveAsExpense')}</Typography>
              </Button>
              <Typography align="center" size="caption" tone="muted">{t('today.affordability.simulationNote')}</Typography>
            </>
          ) : (
            <Button disabled={isCheckingAffordability} fullWidth size="lg" type="submit" variant="accent">
              <Typography as="span" className={styles.inheritText} weight="semibold">
                {isCheckingAffordability ? t('common.checking') : t('form.runCheck')}
              </Typography>
            </Button>
          )}
        </form>
      </BottomSheetModal>
    </section>
  )
}
