import { type FormEvent, useCallback, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { FinancialCheckpoint } from '@/domain/types'
import { getVisibleForecastDays } from '@/features/forecast/lib/forecast-screen-model'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateWithoutYear } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/Badge'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { IconButton } from '@/shared/ui/IconButton'
import { Screen } from '@/shared/ui/Screen'
import { ScrollArea } from '@/shared/ui/ScrollArea'
import { Card, Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { TransientNotice, type TransientNoticeState } from '@/shared/ui/TransientNotice'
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
  const [correctionAmountInvalid, setCorrectionAmountInvalid] = useState(false)
  const [completionRequest, setCompletionRequest] = useState<{
    checkpoint: FinancialCheckpoint
    occurrenceDate: string
  } | null>(null)
  const [isCompletionOpen, setIsCompletionOpen] = useState(false)
  const [isCorrectionOpen, setIsCorrectionOpen] = useState(false)
  const [notice, setNotice] = useState<TransientNoticeState | null>(null)
  const clearCompletionRequest = useCallback(() => setCompletionRequest(null), [])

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

  function requestCompletion(checkpoint: FinancialCheckpoint, occurrenceDate: string) {
    setCompletionRequest({ checkpoint, occurrenceDate })
    setIsCompletionOpen(true)
  }

  async function confirmCompletion() {
    if (!completionRequest) {
      return
    }

    const { checkpoint, occurrenceDate } = completionRequest
    await resolveCheckpointOccurrence({
      checkpointId: checkpoint.id,
      occurrenceDate,
      status: 'completed',
    })
    setIsCompletionOpen(false)
    setNotice({
      message: t('forecast.completedNow', { title: checkpoint.title }),
      role: 'status',
    })
  }

  async function submitCorrection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(correctionAmount)

    if (!correctionAmount.trim() || !Number.isFinite(amount)) {
      setCorrectionAmountInvalid(true)
      setNotice({ message: t('message.balanceAmountRequired'), role: 'alert' })
      return
    }

    await addBalanceCorrection({ amount, reason: 'manual_correction' })
    setCorrectionAmountInvalid(false)
    setIsCorrectionOpen(false)
    setNotice({ message: t('message.balanceUpdated'), role: 'status' })
  }

  return (
    <Screen contentClassName={styles.forecastLayout}>
      <Surface as="section" className={styles.balanceSummary} tone="accent">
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

      <TransientNotice
        message={notice?.message ?? null}
        role={notice?.role}
        onDismiss={() => setNotice(null)}
      />

      <Surface as="section" className={styles.timelineCard}>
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
                        {formatDateWithoutYear(day.date, intlLocale)}
                      </Typography>
                      <Typography as="span" numeric size="caption" tone="muted">
                        {dayDelta > 0 ? '+' : dayDelta < 0 ? '−' : ''}{formatAmount(Math.abs(dayDelta), intlLocale)}
                      </Typography>
                      <span aria-hidden="true" className={styles.metaActionSpacer} />
                    </div>
                    <div className={styles.timelineDetails}>
                      {dayCheckpoints.length > 0 ? (
                        <div className={styles.checkpointStack}>
                          {dayCheckpoints.map((checkpoint) => (
                            <Typography
                              as="span"
                              className={styles.checkpointTitle}
                              key={checkpoint.id}
                              truncate
                              weight="semibold"
                            >
                              {checkpoint.title}
                            </Typography>
                          ))}
                        </div>
                      ) : (
                        <Typography as="span" className={styles.checkpointTitle} size="body">
                          {t('forecast.baselineDay')}
                        </Typography>
                      )}
                      <Typography as="strong" className={styles.timelineBalance} numeric size="body" weight="bold">
                        {formatAmount(day.endingBalance, intlLocale)}
                      </Typography>
                      <div className={styles.checkpointActions}>
                        {dayCheckpoints.length === 0 ? (
                          <span aria-hidden="true" className={styles.actionSpacer} />
                        ) : dayCheckpoints.map((checkpoint) => (
                          checkpoint.effect !== 'target_reserve' ? (
                            <IconButton
                              disabled={isSaving}
                              iconSize="md"
                              key={checkpoint.id}
                              label={t('forecast.completeNow')}
                              name="check"
                              size="sm"
                              title={t('forecast.completeNow')}
                              tone="success"
                              variant="unstyled"
                              onClick={() => requestCompletion(checkpoint, day.date)}
                            />
                          ) : (
                            <span aria-hidden="true" className={styles.actionSpacer} key={checkpoint.id} />
                          )
                        ))}
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </ScrollArea>
      </Surface>

      <Surface as="section" className={styles.correctionCard}>
        <div className={styles.correctionHeading}>
          <div>
            <Typography as="h3" size="label" weight="bold">{t('today.correction.confirmTitle')}</Typography>
            <Typography as="p" size="caption" tone="muted">{t('today.correction.confirmHint')}</Typography>
          </div>
          <Button size="sm" type="button" onClick={() => setIsCorrectionOpen(true)}>
            <Typography as="span" className={styles.inheritColor} size="caption" weight="semibold">
              {t('today.correction.updateShort')}
            </Typography>
          </Button>
        </div>
      </Surface>

      <BottomSheetModal
        closeLabel={t('forecast.completeConfirmClose')}
        open={isCompletionOpen && completionRequest !== null}
        title={t('forecast.completeConfirmTitle')}
        onAfterClose={clearCompletionRequest}
        onOpenChange={setIsCompletionOpen}
      >
        {completionRequest ? (
          <div className={styles.completionConfirmation}>
            <Typography as="p" tone="muted">
              {t('forecast.completeConfirmDescription', {
                title: completionRequest.checkpoint.title,
              })}
            </Typography>
            <div className={styles.completionActions}>
              <Button
                fullWidth
                size="sm"
                variant="secondary"
                onClick={() => setIsCompletionOpen(false)}
              >
                <Typography as="span" className={styles.inheritColor} size="caption" weight="semibold">
                  {t('common.cancel')}
                </Typography>
              </Button>
              <Button
                disabled={isSaving}
                fullWidth
                size="sm"
                onClick={() => void confirmCompletion()}
              >
                <Typography as="span" className={styles.inheritColor} size="caption" weight="semibold">
                  {t('forecast.completeConfirmAction')}
                </Typography>
              </Button>
            </div>
          </div>
        ) : null}
      </BottomSheetModal>

      <BottomSheetModal
        closeLabel={t('today.correction.close')}
        open={isCorrectionOpen}
        title={t('today.correction.update')}
        onAfterClose={() => {
          setCorrectionAmount('')
          setCorrectionAmountInvalid(false)
        }}
        onOpenChange={setIsCorrectionOpen}
      >
        <form className={styles.correctionFields} onSubmit={submitCorrection}>
          <TextInput
            aria-invalid={correctionAmountInvalid || undefined}
            inputMode="decimal"
            label={t('today.correction.placeholder')}
            name="balance-correction"
            value={correctionAmount}
            onChange={(event) => {
              setCorrectionAmount(event.target.value)
              setCorrectionAmountInvalid(false)
            }}
          />
          <Button disabled={isSaving} type="submit">
            <Typography as="span" className={styles.inheritColor} size="body" weight="semibold">
              {t('today.correction.update')}
            </Typography>
          </Button>
        </form>
      </BottomSheetModal>
    </Screen>
  )
}
