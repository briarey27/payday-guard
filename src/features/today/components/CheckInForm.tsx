import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'

import styles from '../TodayScreen.module.css'

interface CheckInFormProps {
  checkInForm: TodayScreenController['checkInForm']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
}

export function CheckInForm({ checkInForm, i18n, isSaving }: CheckInFormProps) {
  const { intlLocale, t } = i18n
  const existingSummary = checkInForm.existing
    ? checkInForm.existing.status === 'within_limit'
      ? t('today.checkIn.savedWithin')
      : checkInForm.existing.status === 'under_limit'
        ? t('today.checkIn.savedUnder', { amount: formatAmount(checkInForm.existing.deltaAmount ?? 0, intlLocale) })
        : t('today.checkIn.savedOver', { amount: formatAmount(checkInForm.existing.deltaAmount ?? 0, intlLocale) })
    : null

  if (checkInForm.existing && !checkInForm.isEditing) {
    return (
      <section className={styles.checkInCard}>
        <h3>{t('today.checkIn.savedTitle')}</h3>
        <p className={styles.checkInHelper}>{existingSummary}</p>
        <Button className={styles.checkInEdit} disabled={isSaving} variant="ghost" onClick={checkInForm.startEditing}>
          {t('today.checkIn.edit')}
        </Button>
      </section>
    )
  }

  return (
    <form className={styles.checkInCard} onSubmit={checkInForm.submit}>
      <h3>{checkInForm.isEditing ? t('today.checkIn.editTitle') : t('today.checkIn.title')}</h3>
      <p className={styles.checkInHelper}>{t('today.checkIn.approximate')}</p>
      <div className={styles.checkInChoices}>
        <Button className={styles.checkInPrimary} disabled={isSaving} onClick={() => void checkInForm.saveWithinLimit()}>
          ✓ {t('today.checkIn.within')}
        </Button>
        <Button aria-pressed={checkInForm.status === 'under_limit'} className={styles.checkInChoice} disabled={isSaving} variant="ghost" onClick={() => checkInForm.setStatus('under_limit')}>
          − {t('today.checkIn.under')}
        </Button>
        <Button aria-pressed={checkInForm.status === 'over_limit'} className={styles.checkInChoice} disabled={isSaving} variant="ghost" onClick={() => checkInForm.setStatus('over_limit')}>
          + {t('today.checkIn.over')}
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
                {formatAmount(amount, intlLocale)}
              </Button>
            ))}
          </div>
          <Button className={styles.fullAction} disabled={isSaving} type="submit">
            {checkInForm.isEditing ? t('today.checkIn.saveChanges') : t('today.checkIn.save')}
          </Button>
        </>
      ) : null}
      {checkInForm.isEditing ? (
        <Button disabled={isSaving} variant="ghost" onClick={checkInForm.cancelEditing}>
          {t('today.checkIn.cancel')}
        </Button>
      ) : null}
    </form>
  )
}
