import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface CheckInFormProps {
  checkInForm: TodayScreenController['checkInForm']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
}

export function CheckInForm({ checkInForm, i18n, isSaving }: CheckInFormProps) {
  const { intlLocale, t } = i18n

  return (
    <form className={`card ${styles.formGrid}`} onSubmit={checkInForm.submit}>
      <Eyebrow>{t('today.checkIn.eyebrow')}</Eyebrow>
      <h3>{t('today.checkIn.title')}</h3>
      <div className={styles.segmentedActions}>
        <Button disabled={isSaving} onClick={() => void checkInForm.saveWithinLimit()}>
          {t('today.checkIn.within')}
        </Button>
        <Button variant="ghost" onClick={() => checkInForm.setStatus('under_limit')}>
          {t('today.checkIn.under')}
        </Button>
        <Button variant="ghost" onClick={() => checkInForm.setStatus('over_limit')}>
          {t('today.checkIn.over')}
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
          <div className={styles.segmentedActions}>
            {[5, 10, 25, 50].map((amount) => (
              <Button variant="ghost" key={amount} onClick={() => checkInForm.setDelta(String(amount))}>
                {formatAmount(amount, intlLocale)}
              </Button>
            ))}
          </div>
          <Button disabled={isSaving} type="submit">{t('today.checkIn.save')}</Button>
        </>
      ) : null}
    </form>
  )
}
