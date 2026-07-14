import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { FinancialCheckpoint } from '@/domain/types'
import { getVisibleForecastDays } from '@/features/forecast/lib/forecast-screen-model'
import { useI18n } from '@/shared/i18n/useI18n'
import { diffInCalendarDays, formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { Screen } from '@/shared/ui/Screen'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from './ForecastScreen.module.css'

export function ForecastScreen() {
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const settings = useAppStore(appStoreSelectors.settings)
  const status = useAppStore(appStoreSelectors.status)
  const checkpoints = useAppStore(appStoreSelectors.financialCheckpoints)
  const resolveCheckpointOccurrence = useAppStore(appStoreSelectors.resolveCheckpointOccurrence)
  const addBalanceCorrection = useAppStore(appStoreSelectors.addBalanceCorrection)
  const isSaving = useAppStore(appStoreSelectors.isSaving)
  const { intlLocale, t } = useI18n()
  const [correctionAmount, setCorrectionAmount] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const checkpointLookup = useMemo(
    () => new Map(checkpoints.map((checkpoint) => [checkpoint.id, checkpoint])),
    [checkpoints],
  )

  if (status === 'loading' || status === 'idle') {
    return <div className="card">{t('common.loadingForecast')}</div>
  }

  if (!snapshot || !settings) {
    return <div className="card">{t('forecast.empty')}</div>
  }

  const visibleDays = getVisibleForecastDays(snapshot.forecast)

  async function completeNow(checkpoint: FinancialCheckpoint, occurrenceDate: string) {
    if (checkpoint.recurrence !== 'monthly') {
      return
    }

    await resolveCheckpointOccurrence({
      checkpointId: checkpoint.id,
      occurrenceDate,
      status: 'completed',
    })
    setNotice(t('forecast.completedNow', { title: checkpoint.title }))
  }

  async function submitCorrection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(correctionAmount)

    if (!Number.isFinite(amount)) {
      return
    }

    await addBalanceCorrection({ amount, reason: 'manual_correction' })
    setCorrectionAmount('')
    setNotice(t('message.balanceUpdated'))
  }

  return (
    <Screen>
      <section className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <Eyebrow>{t('forecast.windowEnd')}</Eyebrow>
          <h3>{formatDateForDisplay(snapshot.planningWindow.endDate, intlLocale)}</h3>
          <p>{snapshot.planningWindow.mode}</p>
        </article>
        <article className={styles.summaryCard}>
          <Eyebrow>{t('forecast.firstRiskyDay')}</Eyebrow>
          <h3>{snapshot.firstRiskyDate ? formatDateForDisplay(snapshot.firstRiskyDate, intlLocale) : t('common.none')}</h3>
          <p>{t(`enum.riskLevel.${snapshot.riskLevel}`)}</p>
        </article>
      </section>

      {notice ? <p className={styles.notice}>{notice}</p> : null}

      <ol className={styles.timeline}>
        {visibleDays.map((day, index) => {
          const dayCheckpoints = [...new Set(day.checkpointIds)]
            .map((id) => checkpointLookup.get(id))
            .filter((checkpoint): checkpoint is FinancialCheckpoint => Boolean(checkpoint))
          const nextDay = visibleDays[index + 1]
          const intervalDays = nextDay ? Math.max(0, diffInCalendarDays(nextDay.date, day.date) - 1) : 0

          return (
            <li key={day.date}>
              <article className={`${styles.eventDay} ${day.isRisky ? styles.eventDayRisky : ''}`}>
                <header className={styles.eventHeader}>
                  <strong>{formatDateForDisplay(day.date, intlLocale)}</strong>
                  <div className={styles.endingBalance}>
                    <span>{t('forecast.balanceAfterEvents')}</span>
                    <strong>{formatAmount(day.endingBalance, intlLocale)}</strong>
                  </div>
                </header>

                {dayCheckpoints.length > 0 ? (
                  <ul className={styles.movementList}>
                    {dayCheckpoints.map((checkpoint) => (
                      <li className={styles.movement} key={checkpoint.id}>
                        <div className={styles.movementCopy}>
                          <strong>{checkpoint.title}</strong>
                          <span>{t(`enum.effect.${checkpoint.effect}`)}</span>
                        </div>
                        <span className={`${styles.movementAmount} ${checkpoint.effect === 'inflow' ? styles.inflow : checkpoint.effect === 'outflow' ? styles.outflow : styles.reserveAmount}`}>
                          {checkpoint.effect === 'inflow' ? '+' : checkpoint.effect === 'outflow' ? '−' : ''}{formatAmount(checkpoint.amount, intlLocale)}
                        </span>
                        {checkpoint.recurrence === 'monthly' && checkpoint.effect !== 'target_reserve' ? (
                          <div className={styles.actions}>
                            <Button disabled={isSaving} variant="ghost" onClick={() => void completeNow(checkpoint, day.date)}>
                              {t('forecast.completeNow')}
                            </Button>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>{t('forecast.baselineDay')}</p>
                )}

                {day.optionalExpensesTotal > 0 ? (
                  <p>{t('forecast.exactExpenses', { amount: formatAmount(day.optionalExpensesTotal, intlLocale) })}</p>
                ) : null}
              </article>

              {nextDay ? (
                <div className={styles.interval}>
                  <span>
                    <strong>{formatAmount(snapshot.dailySafeLimit, intlLocale)}</strong>
                    {' · '}
                    {t('forecast.daysBetween', { count: intervalDays })}
                  </span>
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>

      <form className={`card ${styles.correctionForm}`} onSubmit={submitCorrection}>
        <Eyebrow>{t('today.correction.eyebrow')}</Eyebrow>
        <h3>{t('today.correction.title')}</h3>
        <TextInput
          inputMode="decimal"
          label={t('today.correction.placeholder')}
          value={correctionAmount}
          onChange={(event) => setCorrectionAmount(event.target.value)}
        />
        <Button disabled={isSaving} type="submit">{t('today.correction.update')}</Button>
      </form>
    </Screen>
  )
}
