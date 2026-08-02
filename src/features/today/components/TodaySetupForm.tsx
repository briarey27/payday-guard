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
      <TextInput
        aria-invalid={setupForm.errors.balance || undefined}
        inputMode="decimal"
        label={t('today.setup.currentBalance')}
        value={setupForm.balance}
        onChange={(event) => setupForm.setBalance(event.target.value)}
      />
      <Typography tone="muted">{t('today.setup.eventsHint')}</Typography>
      <Button disabled={isSaving} size="sm" type="submit">
        <Typography as="span" size="caption" tone="inverse" weight="semibold">
          {isSaving ? t('common.saving') : t('today.setup.save')}
        </Typography>
      </Button>
    </Surface>
  )
}
