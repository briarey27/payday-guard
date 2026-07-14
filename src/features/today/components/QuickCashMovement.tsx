import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface QuickCashMovementProps {
  cashMovementForm: TodayScreenController['cashMovementForm']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
}

function DirectionIcon({ direction }: { direction: 'inflow' | 'outflow' }) {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d={direction === 'inflow' ? 'm7 14 5-5 5 5M12 9v10' : 'm7 10 5 5 5-5M12 5v10'}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

export function QuickCashMovement({ cashMovementForm, i18n, isSaving }: QuickCashMovementProps) {
  const { t } = i18n

  return (
    <section className={`card ${styles.quickMovementCard}`}>
      <div className={styles.quickMovementHeading}>
        <div>
          <Eyebrow>{t('today.cashMovement.eyebrow')}</Eyebrow>
          <h3>{t('today.cashMovement.title')}</h3>
        </div>
        <span>{t('today.cashMovement.now')}</span>
      </div>

      <div className={styles.quickMovementChoices}>
        {(['inflow', 'outflow'] as const).map((direction) => (
          <button
            aria-pressed={cashMovementForm.direction === direction}
            className={direction === 'inflow' ? styles.quickMovementInflow : styles.quickMovementOutflow}
            key={direction}
            type="button"
            onClick={() => cashMovementForm.selectDirection(direction)}
          >
            <DirectionIcon direction={direction} />
            <span>{t(`today.cashMovement.${direction}`)}</span>
          </button>
        ))}
      </div>

      {cashMovementForm.direction ? (
        <form className={styles.quickMovementForm} onSubmit={cashMovementForm.submit}>
          <TextInput
            autoFocus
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
              {t('common.cancel')}
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? t('common.saving') : t('today.cashMovement.save')}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  )
}
