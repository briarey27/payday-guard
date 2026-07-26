import { type FormEvent, useState } from 'react'

import { classifyDailyCheckInSpend } from '@/domain/daily-check-ins'
import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { readNumber } from '@/features/today/lib/today-screen-model'
import { formatAmount } from '@/shared/lib/format'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { Slider } from '@/shared/ui/Slider'
import { TextInput } from '@/shared/ui/TextInput'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface CheckInFormProps {
  checkInForm: TodayScreenController['checkInForm']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
}

const MAX_DAILY_LIMIT_MULTIPLIER = 3
const MONEY_PRECISION = 100

export function CheckInForm({ checkInForm, i18n, isSaving }: CheckInFormProps) {
  const { intlLocale, t } = i18n
  const [isOpen, setIsOpen] = useState(false)
  const dailyLimit = Math.max(0, checkInForm.dailyLimit)
  const maximumSliderAmount = Math.round(
    dailyLimit * MAX_DAILY_LIMIT_MULTIPLIER * MONEY_PRECISION,
  ) / MONEY_PRECISION
  const enteredAmount = Math.max(0, readNumber(checkInForm.amount))
  const sliderAmount = Math.min(maximumSliderAmount, enteredAmount)
  const classification = classifyDailyCheckInSpend(dailyLimit, enteredAmount)
  const comparison = classification.status === 'under_limit'
    ? t('today.checkIn.amountUnder', {
        amount: formatAmount(classification.deltaAmount ?? 0, intlLocale),
      })
    : classification.status === 'over_limit'
      ? t('today.checkIn.amountOver', {
          amount: formatAmount(classification.deltaAmount ?? 0, intlLocale),
        })
      : t('today.checkIn.amountWithin')
  function openCheckIn() {
    checkInForm.start()
    setIsOpen(true)
  }

  async function submitCheckIn(event: FormEvent<HTMLFormElement>) {
    const saved = await checkInForm.submit(event)

    if (saved) {
      setIsOpen(false)
    }
  }

  return (
    <>
      <section className={styles.compactAction}>
        <Button
          disabled={isSaving}
          fullWidth
          size="sm"
          variant={checkInForm.existing ? 'ghost' : 'primary'}
          onClick={openCheckIn}
        >
          <Typography as="span" size="caption" tone={checkInForm.existing ? 'default' : 'inverse'} weight="semibold">
            {t('today.checkIn.open')}
          </Typography>
        </Button>
      </section>

      <BottomSheetModal
        closeLabel={t('today.checkIn.close')}
        open={isOpen}
        title={checkInForm.isEditing ? t('today.checkIn.editTitle') : t('today.checkIn.title')}
        onAfterClose={checkInForm.cancel}
        onOpenChange={setIsOpen}
      >
        <form className={styles.checkInSheet} onSubmit={submitCheckIn}>
          <Typography size="caption" tone="muted">
            {t('today.checkIn.approximate')}
          </Typography>

          <div className={styles.checkInSummary}>
            <div>
              <Typography size="caption" tone="muted">
                {t('today.checkIn.dailyLimit')}
              </Typography>
              <Typography numeric size="label" weight="bold">
                {formatAmount(dailyLimit, intlLocale)}
              </Typography>
            </div>
            <Typography
              align="end"
              className={styles.checkInComparison}
              size="caption"
              tone={classification.status === 'over_limit' ? 'warning' : 'success'}
              truncate
              weight="semibold"
            >
              {comparison}
            </Typography>
          </div>

          <Slider
            aria-valuetext={formatAmount(sliderAmount, intlLocale)}
            disabled={isSaving || maximumSliderAmount === 0}
            endLabel={formatAmount(maximumSliderAmount, intlLocale)}
            label={t('today.checkIn.slider')}
            max={maximumSliderAmount}
            min={0}
            startLabel={formatAmount(0, intlLocale)}
            step="0.01"
            value={sliderAmount}
            valueLabel={formatAmount(enteredAmount, intlLocale)}
            onChange={(event) => checkInForm.setAmount(event.target.value)}
          />

          <TextInput
            aria-invalid={checkInForm.amountInvalid || undefined}
            inputMode="decimal"
            label={t('today.checkIn.amount')}
            placeholder="0"
            value={checkInForm.amount}
            variant="amount"
            onChange={(event) => checkInForm.setAmount(event.target.value)}
          />

          <Button
            className={styles.fullAction}
            disabled={isSaving}
            loading={isSaving}
            loadingLabel={t('common.saving')}
            size="lg"
            type="submit"
          >
            <Typography as="span" tone="inverse" weight="semibold">
              {checkInForm.isEditing ? t('today.checkIn.saveChanges') : t('today.checkIn.save')}
            </Typography>
          </Button>
        </form>
      </BottomSheetModal>
    </>
  )
}
