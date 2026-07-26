import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Button } from '@/shared/ui/Button'
import { Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface TodaySetupFormProps {
  i18n: TodayScreenController['i18n']
  isSaving: boolean
  setupForm: TodayScreenController['setupForm']
}

export function TodaySetupForm({
  i18n,
  isSaving,
  setupForm,
}: TodaySetupFormProps) {
  const { t } = i18n

  return (
    <Surface as="form" className={styles.formGrid} radius="lg" onSubmit={setupForm.submit}>
      <TextInput aria-invalid={setupForm.errors.balance || undefined} label={t('today.setup.currentBalance')} value={setupForm.balance} inputMode="decimal" onChange={(event) => setupForm.setBalance(event.target.value)} />
      <TextInput aria-invalid={setupForm.errors.incomeAmount || undefined} label={t('today.setup.incomeAmount')} value={setupForm.incomeAmount} inputMode="decimal" onChange={(event) => setupForm.setIncomeAmount(event.target.value)} />
      <TextInput aria-invalid={setupForm.errors.incomeDate || undefined} label={t('today.setup.incomeDate')} type="date" value={setupForm.incomeDate} onChange={(event) => setupForm.setIncomeDate(event.target.value)} />
      <TextInput aria-invalid={setupForm.errors.paymentTitle || undefined} label={t('today.setup.paymentTitle')} value={setupForm.paymentTitle} onChange={(event) => setupForm.setPaymentTitle(event.target.value)} />
      <TextInput aria-invalid={setupForm.errors.paymentAmount || undefined} label={t('today.setup.paymentAmount')} value={setupForm.paymentAmount} inputMode="decimal" onChange={(event) => setupForm.setPaymentAmount(event.target.value)} />
      <TextInput aria-invalid={setupForm.errors.paymentDate || undefined} label={t('today.setup.paymentDate')} type="date" value={setupForm.paymentDate} onChange={(event) => setupForm.setPaymentDate(event.target.value)} />
      <TextInput label={t('today.setup.reserveTitle')} value={setupForm.reserveTitle} onChange={(event) => setupForm.setReserveTitle(event.target.value)} />
      <TextInput label={t('today.setup.reserveAmount')} value={setupForm.reserveAmount} inputMode="decimal" onChange={(event) => setupForm.setReserveAmount(event.target.value)} />
      <TextInput label={t('today.setup.reserveDate')} type="date" value={setupForm.reserveDate} onChange={(event) => setupForm.setReserveDate(event.target.value)} />
      <Button disabled={isSaving} size="sm" type="submit">
        <Typography as="span" size="caption" tone="inverse" weight="semibold">
          {isSaving ? t('common.saving') : t('today.setup.save')}
        </Typography>
      </Button>
    </Surface>
  )
}
