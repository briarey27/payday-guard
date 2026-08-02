import { type FormEvent, useState } from 'react'

import type { CashMovementDirection } from '@/domain/types'
import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { Checkbox } from '@/shared/ui/Checkbox'
import { Icon } from '@/shared/ui/Icon'
import { Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface QuickCashMovementProps {
  cashMovementForm: TodayScreenController['cashMovementForm']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
}

export function QuickCashMovement({ cashMovementForm, i18n, isSaving }: QuickCashMovementProps) {
  const { intlLocale, t } = i18n
  const [isOpen, setIsOpen] = useState(false)

  function openMovement(direction: CashMovementDirection) {
    cashMovementForm.selectDirection(direction)
    setIsOpen(true)
  }

  async function submitMovement(event: FormEvent<HTMLFormElement>) {
    const saved = await cashMovementForm.submit(event)

    if (saved) {
      setIsOpen(false)
    }
  }

  return (
    <Surface as="section" className={styles.quickMovementCard} radius="lg">
      <div className={styles.quickMovementHeading}>
        <div>
          <Typography as="h3" size="label" weight="bold">{t('today.cashMovement.title')}</Typography>
          <Typography size="caption" tone="muted">{t('today.cashMovement.eyebrow')}</Typography>
        </div>
      </div>

      <div className={styles.quickMovementChoices}>
        {(['inflow', 'outflow'] as const).map((direction) => (
          <Button
            aria-pressed={cashMovementForm.direction === direction}
            className={styles.quickMovementChoice}
            key={direction}
            size="sm"
            variant={direction}
            onClick={() => openMovement(direction)}
          >
            <Icon name={direction === 'inflow' ? 'arrow-in' : 'arrow-out'} size="sm" />
            <Typography as="span" className={styles.inheritText} size="caption" weight="semibold">{t(`today.cashMovement.${direction}`)}</Typography>
          </Button>
        ))}
      </div>

      <BottomSheetModal
        closeLabel={t('today.cashMovement.close')}
        open={isOpen}
        title={cashMovementForm.direction
          ? t(`today.cashMovement.${cashMovementForm.direction}`)
          : t('today.cashMovement.title')}
        onAfterClose={cashMovementForm.cancel}
        onOpenChange={setIsOpen}
      >
        <form className={styles.affordabilitySheet} onSubmit={submitMovement}>
          <TextInput
            aria-invalid={cashMovementForm.amountInvalid || undefined}
            inputMode="decimal"
            label={t('today.cashMovement.amount')}
            placeholder="0"
            value={cashMovementForm.amount}
            onChange={(event) => cashMovementForm.setAmount(event.target.value)}
          />
          {cashMovementForm.direction === 'inflow' ? (
            <Checkbox
              checked={cashMovementForm.isBorrowing}
              label={t('today.cashMovement.borrowing.label')}
              onChange={(event) => cashMovementForm.setBorrowing(event.target.checked)}
            />
          ) : null}
          {cashMovementForm.direction === 'inflow' && cashMovementForm.isBorrowing ? (
            <TextInput
              aria-invalid={cashMovementForm.repaymentDateInvalid || undefined}
              hint={t('today.cashMovement.borrowing.repaymentHint')}
              label={t('today.cashMovement.borrowing.repaymentDate')}
              min={cashMovementForm.today}
              type="date"
              value={cashMovementForm.repaymentDate}
              onChange={(event) => cashMovementForm.setRepaymentDate(event.target.value)}
            />
          ) : null}
          {cashMovementForm.direction === 'outflow' ? (
            <div className={styles.quickMovementOption}>
              <Checkbox
                checked={cashMovementForm.usesFinancialProtection}
                disabled={cashMovementForm.financialProtectionAvailable <= 0}
                label={t('today.cashMovement.financialProtection.label')}
                onChange={(event) => cashMovementForm.setUseFinancialProtection(event.target.checked)}
              />
              <Typography as="p" size="caption" tone="muted">
                {t('today.cashMovement.financialProtection.hint', {
                  amount: formatAmount(cashMovementForm.financialProtectionAvailable, intlLocale),
                })}
              </Typography>
            </div>
          ) : null}
          <TextInput
            label={t('today.cashMovement.note')}
            placeholder={t('today.cashMovement.notePlaceholder')}
            value={cashMovementForm.note}
            onChange={(event) => cashMovementForm.setNote(event.target.value)}
          />
          <div className={styles.quickMovementActions}>
            <Button disabled={isSaving} variant="secondary" onClick={() => setIsOpen(false)}>
              <Typography as="span" weight="semibold">{t('common.cancel')}</Typography>
            </Button>
            <Button disabled={isSaving} type="submit">
              <Typography as="span" tone="inverse" weight="semibold">
                {isSaving ? t('common.saving') : t('today.cashMovement.save')}
              </Typography>
            </Button>
          </div>
        </form>
      </BottomSheetModal>
    </Surface>
  )
}
