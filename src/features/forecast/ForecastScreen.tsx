import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { FinancialCheckpoint } from '@/domain/types'
import { getVisibleForecastDays } from '@/features/forecast/lib/forecast-screen-model'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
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
  const [isCorrectionOpen, setIsCorrectionOpen] = useState(false)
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
    setIsCorrectionOpen(false)
    setNotice(t('message.balanceUpdated'))
  }

  return (
    <Screen contentClassName={styles.forecastLayout}>
      <section className={styles.balanceSummary}>
        <div className={styles.balanceHeading}>
          <Eyebrow>{t('today.balance.eyebrow')}</Eyebrow>
          <span className={styles.confidencePill}>
            <span aria-hidden="true" />
            {t('today.balance.confidence', {
              confidence: t(`enum.balanceConfidence.${snapshot.balanceConfidence}`),
            })}
          </span>
        </div>
        <strong className={styles.balanceValue}>{formatAmount(snapshot.currentBalance, intlLocale)}</strong>
        <p>{t('today.protected.minimumSurplus', { amount: formatAmount(snapshot.minProjectedSurplus, intlLocale) })}</p>
        <span className="sr-only">{t(`enum.planningMode.${snapshot.planningWindow.mode}`)}</span>
      </section>

      {notice ? <p className={styles.notice}>{notice}</p> : null}

      <section className={styles.timelineCard}>
        <header className={styles.timelineHeader}>
          <h2>{t('forecast.toWindowEnd')}</h2>
          <span>{t('today.hero.days', { count: snapshot.planningWindow.daysUntilEnd })}</span>
        </header>
        <ol className={styles.timeline}>
          {visibleDays.map((day) => {
            const dayCheckpoints = [...new Set(day.checkpointIds)]
              .map((id) => checkpointLookup.get(id))
              .filter((checkpoint): checkpoint is FinancialCheckpoint => Boolean(checkpoint))
            const dayDelta = day.inflowsTotal - day.outflowsTotal - day.optionalExpensesTotal

            return (
              <li className={day.isRisky ? styles.timelineItemRisky : styles.timelineItem} key={day.date}>
                <span aria-hidden="true" className={styles.timelineDot} />
                <div className={styles.timelineCopy}>
                  <div className={styles.timelineMeta}>
                    <strong>{formatDateForDisplay(day.date, intlLocale)}</strong>
                    <span>{dayDelta > 0 ? '+' : dayDelta < 0 ? '−' : ''}{formatAmount(Math.abs(dayDelta), intlLocale)}</span>
                  </div>
                  {dayCheckpoints.length > 0 ? (
                    <div className={styles.checkpointStack}>
                      {dayCheckpoints.map((checkpoint) => (
                        <div className={styles.checkpointLine} key={checkpoint.id}>
                          <span>{checkpoint.title}</span>
                          {checkpoint.effect !== 'target_reserve' ? (
                            <Button
                              className={styles.completeButton}
                              disabled={isSaving}
                              variant="ghost"
                              onClick={() => void completeNow(checkpoint, day.date)}
                            >
                              {t('forecast.completeNow')}
                            </Button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className={styles.baseline}>{t('forecast.baselineDay')}</span>
                  )}
                </div>
                <strong className={styles.timelineBalance}>{formatAmount(day.endingBalance, intlLocale)}</strong>
              </li>
            )
          })}
        </ol>
      </section>

      <form className={styles.correctionCard} onSubmit={submitCorrection}>
        <div className={styles.correctionHeading}>
          <div>
            <h3>{t('today.correction.confirmTitle')}</h3>
            <p>{t('today.correction.confirmHint')}</p>
          </div>
          <Button type="button" onClick={() => setIsCorrectionOpen((current) => !current)}>
            {t('today.correction.updateShort')}
          </Button>
        </div>
        {isCorrectionOpen ? (
          <div className={styles.correctionFields}>
            <TextInput
              inputMode="decimal"
              label={t('today.correction.placeholder')}
              value={correctionAmount}
              onChange={(event) => setCorrectionAmount(event.target.value)}
            />
            <Button disabled={isSaving} type="submit">{t('today.correction.update')}</Button>
          </div>
        ) : null}
      </form>
    </Screen>
  )
}
