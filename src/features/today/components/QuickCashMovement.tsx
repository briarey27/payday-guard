import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Button } from '@/shared/ui/Button'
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
  const { t } = i18n

  return (
    <Surface as="section" className={styles.quickMovementCard} elevation="card" padding="md" radius="lg">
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
            variant={direction}
            onClick={() => cashMovementForm.selectDirection(direction)}
          >
            <Icon name={direction === 'inflow' ? 'arrow-in' : 'arrow-out'} size="sm" />
            <Typography as="span" className={styles.inheritText} weight="semibold">{t(`today.cashMovement.${direction}`)}</Typography>
          </Button>
        ))}
      </div>

      {cashMovementForm.direction ? (
        <form className={styles.quickMovementForm} onSubmit={cashMovementForm.submit}>
          <TextInput
            inputMode="decimal"
            label={t('today.cashMovement.amount')}
            placeholder="0"
            value={cashMovementForm.amount}
            onChange={(event) => cashMovementForm.setAmount(event.target.value)}
          />
          <TextInput
            label={t('today.cashMovement.note')}
            placeholder={t('today.cashMovement.notePlaceholder')}
            value={cashMovementForm.note}
            onChange={(event) => cashMovementForm.setNote(event.target.value)}
          />
          <div className={styles.quickMovementActions}>
            <Button disabled={isSaving} variant="secondary" onClick={cashMovementForm.cancel}>
              <Typography as="span" weight="semibold">{t('common.cancel')}</Typography>
            </Button>
            <Button disabled={isSaving} type="submit">
              <Typography as="span" tone="inverse" weight="semibold">
                {isSaving ? t('common.saving') : t('today.cashMovement.save')}
              </Typography>
            </Button>
          </div>
        </form>
      ) : null}
    </Surface>
  )
}
