import { type FormEvent, useState } from 'react'

import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface CheckInFormProps {
  checkInForm: TodayScreenController['checkInForm']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
}

export function CheckInForm({ checkInForm, i18n, isSaving }: CheckInFormProps) {
  const { intlLocale, t } = i18n
  const [isOpen, setIsOpen] = useState(false)
  const existingSummary = checkInForm.existing
    ? checkInForm.existing.status === 'within_limit'
      ? t('today.checkIn.savedWithin')
      : checkInForm.existing.status === 'under_limit'
        ? t('today.checkIn.savedUnder', { amount: formatAmount(checkInForm.existing.deltaAmount ?? 0, intlLocale) })
        : t('today.checkIn.savedOver', { amount: formatAmount(checkInForm.existing.deltaAmount ?? 0, intlLocale) })
    : null

  function openCheckIn() {
    if (checkInForm.existing) {
      checkInForm.startEditing()
    }

    setIsOpen(true)
  }

  async function saveWithinLimit() {
    const saved = await checkInForm.saveWithinLimit()

    if (saved) {
      setIsOpen(false)
    }
  }

  async function submitCheckIn(event: FormEvent<HTMLFormElement>) {
    const saved = await checkInForm.submit(event)

    if (saved) {
      setIsOpen(false)
    }
  }

  return (
    <>
      <Surface as="section" className={styles.checkInCard} elevation="card" padding="md" radius="lg">
        <Typography as="h3" size="label" weight="bold">
          {checkInForm.existing ? t('today.checkIn.savedTitle') : t('today.checkIn.title')}
        </Typography>
        <Typography size="caption" tone="muted">
          {existingSummary ?? t('today.checkIn.approximate')}
        </Typography>
        <Button
          className={checkInForm.existing ? styles.checkInEdit : styles.fullAction}
          disabled={isSaving}
          variant={checkInForm.existing ? 'ghost' : 'primary'}
          onClick={openCheckIn}
        >
          <Typography as="span" tone={checkInForm.existing ? 'default' : 'inverse'} weight="semibold">
            {checkInForm.existing ? t('today.checkIn.edit') : t('today.checkIn.open')}
          </Typography>
        </Button>
      </Surface>

      <BottomSheetModal
        closeLabel={t('today.checkIn.close')}
        open={isOpen}
        title={checkInForm.isEditing ? t('today.checkIn.editTitle') : t('today.checkIn.title')}
        onAfterClose={checkInForm.cancelEditing}
        onOpenChange={setIsOpen}
      >
        <form className={styles.affordabilitySheet} onSubmit={submitCheckIn}>
          <Typography size="caption" tone="muted">{t('today.checkIn.approximate')}</Typography>
          <div className={styles.checkInChoices}>
            <Button className={styles.checkInPrimary} disabled={isSaving} onClick={() => void saveWithinLimit()}>
              <Typography as="span" size="caption" tone="inverse" weight="semibold">✓ {t('today.checkIn.within')}</Typography>
            </Button>
            <Button aria-pressed={checkInForm.status === 'under_limit'} className={styles.checkInChoice} disabled={isSaving} variant="ghost" onClick={() => checkInForm.setStatus('under_limit')}>
              <Typography as="span" size="caption" weight="semibold">− {t('today.checkIn.under')}</Typography>
            </Button>
            <Button aria-pressed={checkInForm.status === 'over_limit'} className={styles.checkInChoice} disabled={isSaving} variant="ghost" onClick={() => checkInForm.setStatus('over_limit')}>
              <Typography as="span" size="caption" weight="semibold">+ {t('today.checkIn.over')}</Typography>
            </Button>
          </div>
          {checkInForm.status ? (
            <TextInput
              label={checkInForm.status === 'under_limit' ? t('today.checkIn.deltaLess') : t('today.checkIn.deltaOver')}
              value={checkInForm.delta}
              inputMode="decimal"
              onChange={(event) => checkInForm.setDelta(event.target.value)}
            />
          ) : null}
          {checkInForm.status ? (
            <>
              <div className={styles.deltaChoices}>
                {[5, 10, 25, 50].map((amount) => (
                  <Button disabled={isSaving} variant="ghost" key={amount} onClick={() => checkInForm.setDelta(String(amount))}>
                    <Typography as="span" numeric size="caption" weight="semibold">{formatAmount(amount, intlLocale)}</Typography>
                  </Button>
                ))}
              </div>
              <Button className={styles.fullAction} disabled={isSaving} type="submit">
                <Typography as="span" tone="inverse" weight="semibold">
                  {checkInForm.isEditing ? t('today.checkIn.saveChanges') : t('today.checkIn.save')}
                </Typography>
              </Button>
            </>
          ) : null}
          {checkInForm.isEditing ? (
            <Button disabled={isSaving} variant="ghost" onClick={() => setIsOpen(false)}>
              <Typography as="span" weight="semibold">{t('today.checkIn.cancel')}</Typography>
            </Button>
          ) : null}
        </form>
      </BottomSheetModal>
    </>
  )
}
