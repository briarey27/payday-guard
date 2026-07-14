import { useMemo } from 'react'
import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { Screen } from '@/shared/ui/Screen'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatAmount } from '@/shared/lib/format'
import { formatDateForDisplay } from '@/shared/lib/date'
import { Eyebrow } from '@/shared/ui/Typography'
import { getVisibleForecastDays } from '@/features/forecast/lib/forecast-screen-model'
import type { HistoryUndoEntity } from '@/domain/types'

interface HistoryItem {
  id: string
  undoEntity: HistoryUndoEntity
  title: string
  description: string
  timestamp: string
}

function toTimestamp(value: string) {
  const timestamp = new Date(value).getTime()
  return Number.isFinite(timestamp) ? timestamp : 0
}

export function ForecastScreen() {
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const settings = useAppStore(appStoreSelectors.settings)
  const status = useAppStore(appStoreSelectors.status)
  const checkpoints = useAppStore(appStoreSelectors.financialCheckpoints)
  const dailyCheckIns = useAppStore(appStoreSelectors.dailyCheckIns)
  const balanceCorrections = useAppStore(appStoreSelectors.balanceCorrections)
  const optionalExpenses = useAppStore(appStoreSelectors.optionalExpenses)
  const occurrenceResolutions = useAppStore(appStoreSelectors.checkpointOccurrenceResolutions)
  const historyUndoEntries = useAppStore(appStoreSelectors.historyUndoEntries)
  const undoLastHistoryAction = useAppStore(appStoreSelectors.undoLastHistoryAction)
  const isSaving = useAppStore(appStoreSelectors.isSaving)
  const { intlLocale, t } = useI18n()

  const checkpointLookup = useMemo(
    () => new Map(checkpoints.map((checkpoint) => [checkpoint.id, checkpoint])),
    [checkpoints],
  )
  const undoIndexByEntity = useMemo(
    () => new Map(
      historyUndoEntries.map((entry, index) => [`${entry.entity}:${entry.entityId}`, index]),
    ),
    [historyUndoEntries],
  )
  const recentHistory = useMemo<HistoryItem[]>(
    () =>
      [
        ...dailyCheckIns.map((checkIn) => ({
          id: checkIn.id,
          undoEntity: 'dailyCheckIns' as const,
          title: t('forecast.history.dailyCheckIn'),
          description: `${formatDateForDisplay(checkIn.date, intlLocale)} · ${t(`enum.checkInStatus.${checkIn.status}`)} · ${t('forecast.history.estimatedSpend', { amount: formatAmount(checkIn.estimatedSpendAmount, intlLocale) })}`,
          timestamp: checkIn.recordedAt,
        })),
        ...balanceCorrections.map((correction) => ({
          id: correction.id,
          undoEntity: 'balanceCorrections' as const,
          title: t('forecast.history.balanceCorrection'),
          description: `${formatDateForDisplay(correction.dateTime, intlLocale)} · ${correction.reason} · ${formatAmount(correction.amount, intlLocale)}`,
          timestamp: correction.dateTime,
        })),
        ...optionalExpenses.map((expense) => ({
          id: expense.id,
          undoEntity: 'optionalExpenses' as const,
          title: t('forecast.history.optionalExpense'),
          description: `${formatDateForDisplay(expense.dateTime, intlLocale)} · ${formatAmount(expense.amount, intlLocale)}${expense.note ? ` · ${expense.note}` : ''}`,
          timestamp: expense.dateTime,
        })),
        ...occurrenceResolutions.flatMap((resolution) => {
          const checkpoint = checkpointLookup.get(resolution.checkpointId)

          if (!checkpoint) {
            return []
          }

          return [{
            id: resolution.id,
            undoEntity: 'checkpointOccurrenceResolutions' as const,
            title: t('forecast.history.checkpointOccurrence'),
            description: t('forecast.history.checkpointOccurrenceDescription', {
              amount: formatAmount(checkpoint.amount, intlLocale),
              occurrenceDate: formatDateForDisplay(resolution.occurrenceDate, intlLocale),
              resolvedDate: formatDateForDisplay(resolution.resolvedAt, intlLocale),
              status: t(`enum.status.${resolution.status}`),
              title: checkpoint.title,
            }),
            timestamp: resolution.resolvedAt,
          }]
        }),
      ].sort((left, right) => toTimestamp(right.timestamp) - toTimestamp(left.timestamp)).slice(0, 10),
    [balanceCorrections, checkpointLookup, dailyCheckIns, intlLocale, occurrenceResolutions, optionalExpenses, t],
  )

  if (status === 'loading' || status === 'idle') {
    return <div className="card">{t('common.loadingForecast')}</div>
  }

  if (!snapshot || !settings) {
    return <div className="card">{t('forecast.empty')}</div>
  }

  const visibleDays = getVisibleForecastDays(snapshot.forecast)

  return (
    <Screen>
      <section className="card-grid">
        <article className="card">
          <Eyebrow>{t('forecast.windowEnd')}</Eyebrow>
          <h3>{formatDateForDisplay(snapshot.planningWindow.endDate, intlLocale)}</h3>
          <p>{snapshot.planningWindow.mode}</p>
        </article>
        <article className="card">
          <Eyebrow>{t('forecast.firstRiskyDay')}</Eyebrow>
          <h3>{snapshot.firstRiskyDate ? formatDateForDisplay(snapshot.firstRiskyDate, intlLocale) : t('common.none')}</h3>
          <p>{t(`enum.riskLevel.${snapshot.riskLevel}`)}</p>
        </article>
      </section>

      <article className="card">
        <Eyebrow>{t('forecast.projection')}</Eyebrow>
        <ul className="plain-list">
          {visibleDays.map((day) => (
            <li className={day.isRisky ? 'timeline-row timeline-row--danger' : 'timeline-row'} key={day.date}>
              <strong>{formatDateForDisplay(day.date, intlLocale)}</strong>
              <span>{formatAmount(day.endingBalance, intlLocale)}</span>
              <span>
                {day.inflowsTotal > 0 ? `+${formatAmount(day.inflowsTotal, intlLocale)} ` : ''}
                {day.outflowsTotal > 0 ? `-${formatAmount(day.outflowsTotal, intlLocale)} ` : ''}
                {day.optionalExpensesTotal > 0 ? `-${formatAmount(day.optionalExpensesTotal, intlLocale)} ` : ''}
              </span>
              {day.checkpointIds.length > 0 ? (
                <span>
                  {[...new Set(day.checkpointIds)]
                    .map((id) => checkpointLookup.get(id)?.title)
                    .filter(Boolean)
                    .join(', ')}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </article>

      <article className="card">
        <Eyebrow>{t('forecast.history.title')}</Eyebrow>
        {recentHistory.length === 0 ? (
          <p>{t('forecast.history.none')}</p>
        ) : (
          <ul className="plain-list">
            {recentHistory.map((item) => {
              const undoIndex = undoIndexByEntity.get(`${item.undoEntity}:${item.id}`)
              const isInUndoStack = undoIndex !== undefined
              const canUndo = undoIndex === 0

              return (
                <li className="history-row" key={item.id}>
                  <div className="history-row__content">
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                  </div>
                  {isInUndoStack ? (
                    <button
                      aria-label={canUndo ? t('forecast.history.undoItem') : t('forecast.history.undoItemLocked')}
                      className="icon-button"
                      disabled={!canUndo || isSaving}
                      title={canUndo ? t('forecast.history.undoItem') : t('forecast.history.undoItemLocked')}
                      type="button"
                      onClick={() => void undoLastHistoryAction()}
                    >
                      <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                        <path d="M9 7 4 12l5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                        <path d="M5 12h8a6 6 0 0 1 6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                      </svg>
                    </button>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </article>
    </Screen>
  )
}
