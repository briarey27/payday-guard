import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { FinancialCheckpoint } from '@/domain/types'
import { getVisibleForecastDays } from '@/features/forecast/lib/forecast-screen-model'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { Divider } from '@/shared/ui/Divider'
import { Notice } from '@/shared/ui/Notice'
import { Screen } from '@/shared/ui/Screen'
import { ScrollArea } from '@/shared/ui/ScrollArea'
import { Card, Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { Typography } from '@/shared/ui/Typography'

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
    return (
      <Card>
        <Typography as="p" tone="muted">{t('common.loadingForecast')}</Typography>
      </Card>
    )
  }

  if (!snapshot || !settings) {
    return (
      <Card>
        <Typography as="p" tone="muted">{t('forecast.empty')}</Typography>
      </Card>
    )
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
      <Surface as="section" className={styles.balanceSummary} elevation="card" tone="accent">
        <div className={styles.balanceHeading}>
          <Typography as="p" caps size="caption" tone="muted" weight="semibold">
            {t('today.balance.eyebrow')}
          </Typography>
          <Badge dot size="sm" tone="success">
            <Typography as="span" className={styles.inheritColor} size="caption" weight="semibold">
              {t('today.balance.confidence', {
                confidence: t(`enum.balanceConfidence.${snapshot.balanceConfidence}`),
              })}
            </Typography>
          </Badge>
        </div>
        <Typography as="strong" numeric size="display" weight="bold">
          {formatAmount(snapshot.currentBalance, intlLocale)}
        </Typography>
        <Typography as="p" size="caption" tone="muted">
          {t('today.protected.minimumSurplus', { amount: formatAmount(snapshot.minProjectedSurplus, intlLocale) })}
        </Typography>
        <Typography as="span" visuallyHidden>
          {t(`enum.planningMode.${snapshot.planningWindow.mode}`)}
        </Typography>
      </Surface>

      {notice ? (
        <Notice aria-atomic="true" aria-live="polite" role="status" tone="success">
          <Typography as="p" className={styles.inheritColor} size="body">{notice}</Typography>
        </Notice>
      ) : null}

      <Surface as="section" className={styles.timelineCard} elevation="elevated">
        <header className={styles.timelineHeader}>
          <Typography as="h2" size="title" weight="bold">{t('forecast.toWindowEnd')}</Typography>
          <Typography as="span" size="caption" tone="muted">
            {t('today.hero.days', { count: snapshot.planningWindow.daysUntilEnd })}
          </Typography>
        </header>
        <ScrollArea aria-label={t('forecast.toWindowEnd')} className={styles.timelineScroll}>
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
                      <Typography as="strong" numeric size="caption" tone="muted" weight="semibold">
                        {formatDateForDisplay(day.date, intlLocale)}
                      </Typography>
                      <Typography as="span" numeric size="caption" tone="muted">
                        {dayDelta > 0 ? '+' : dayDelta < 0 ? '−' : ''}{formatAmount(Math.abs(dayDelta), intlLocale)}
                      </Typography>
                    </div>
                    {dayCheckpoints.length > 0 ? (
                      <div className={styles.checkpointStack}>
                        {dayCheckpoints.map((checkpoint) => (
                          <div className={styles.checkpointLine} key={checkpoint.id}>
                            <Typography as="span" truncate weight="semibold">{checkpoint.title}</Typography>
                            {checkpoint.effect !== 'target_reserve' ? (
                              <Button
                                className={styles.completeButton}
                                disabled={isSaving}
                                size="sm"
                                variant="ghost"
                                onClick={() => void completeNow(checkpoint, day.date)}
                              >
                                <Typography as="span" className={styles.inheritColor} size="caption" weight="semibold">
                                  {t('forecast.completeNow')}
                                </Typography>
                              </Button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <Typography as="span" size="body">{t('forecast.baselineDay')}</Typography>
                    )}
                  </div>
                  <Typography as="strong" className={styles.timelineBalance} numeric size="label" weight="bold">
                    {formatAmount(day.endingBalance, intlLocale)}
                  </Typography>
                </li>
              )
            })}
          </ol>
        </ScrollArea>
      </Surface>

      <Surface as="form" className={styles.correctionCard} elevation="elevated" onSubmit={submitCorrection}>
        <div className={styles.correctionHeading}>
          <div>
            <Typography as="h3" size="label" weight="bold">{t('today.correction.confirmTitle')}</Typography>
            <Typography as="p" size="caption" tone="muted">{t('today.correction.confirmHint')}</Typography>
          </div>
          <Button size="lg" type="button" onClick={() => setIsCorrectionOpen((current) => !current)}>
            <Typography as="span" className={styles.inheritColor} size="label" weight="semibold">
              {t('today.correction.updateShort')}
            </Typography>
          </Button>
        </div>
        {isCorrectionOpen ? (
          <>
            <Divider />
            <div className={styles.correctionFields}>
              <TextInput
                inputMode="decimal"
                label={t('today.correction.placeholder')}
                name="balance-correction"
                value={correctionAmount}
                onChange={(event) => setCorrectionAmount(event.target.value)}
              />
              <Button disabled={isSaving} type="submit">
                <Typography as="span" className={styles.inheritColor} size="body" weight="semibold">
                  {t('today.correction.update')}
                </Typography>
              </Button>
            </div>
          </>
        ) : null}
      </Surface>
    </Screen>
  )
}
