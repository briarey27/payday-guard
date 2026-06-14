import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'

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
      <p className="eyebrow">{t('today.checkIn.eyebrow')}</p>
      <h3>{t('today.checkIn.title')}</h3>
      <div className={styles.segmentedActions}>
        <button className="action-button" disabled={isSaving} type="button" onClick={() => void checkInForm.saveWithinLimit()}>
          {t('today.checkIn.within')}
        </button>
        <button className="ghost-button" type="button" onClick={() => checkInForm.setStatus('under_limit')}>
          {t('today.checkIn.under')}
        </button>
        <button className="ghost-button" type="button" onClick={() => checkInForm.setStatus('over_limit')}>
          {t('today.checkIn.over')}
        </button>
      </div>
      {checkInForm.status ? (
        <label>
          {checkInForm.status === 'under_limit' ? t('today.checkIn.deltaLess') : t('today.checkIn.deltaOver')}
          <input value={checkInForm.delta} inputMode="decimal" onChange={(event) => checkInForm.setDelta(event.target.value)} />
        </label>
      ) : null}
      {checkInForm.status ? (
        <>
          <div className={styles.segmentedActions}>
            {[5, 10, 25, 50].map((amount) => (
              <button className="ghost-button" key={amount} type="button" onClick={() => checkInForm.setDelta(String(amount))}>
                {formatAmount(amount, intlLocale)}
              </button>
            ))}
          </div>
          <button className="action-button" disabled={isSaving} type="submit">{t('today.checkIn.save')}</button>
        </>
      ) : null}
    </form>
  )
}
