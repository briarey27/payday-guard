import { useMemo } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { HistoryUndoEntity } from '@/domain/types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'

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

export function HistoryPanel() {
  const checkpoints = useAppStore(appStoreSelectors.financialCheckpoints)
  const dailyCheckIns = useAppStore(appStoreSelectors.dailyCheckIns)
  const balanceCorrections = useAppStore(appStoreSelectors.balanceCorrections)
  const cashMovements = useAppStore(appStoreSelectors.cashMovements)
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
          description: `${formatDateForDisplay(correction.dateTime, intlLocale)} · ${t(`enum.balanceCorrectionReason.${correction.reason}`)} · ${formatAmount(correction.amount, intlLocale)}`,
          timestamp: correction.dateTime,
        })),
        ...cashMovements.map((movement) => ({
          id: movement.id,
          undoEntity: 'cashMovements' as const,
          title: t(`forecast.history.cashMovement.${movement.direction}`),
          description: `${formatDateForDisplay(movement.dateTime, intlLocale)} · ${movement.direction === 'inflow' ? '+' : '−'}${formatAmount(movement.amount, intlLocale)}${movement.note ? ` · ${movement.note}` : ''}`,
          timestamp: movement.dateTime,
        })),
        ...optionalExpenses.map((expense) => ({
          id: expense.id,
          undoEntity: 'optionalExpenses' as const,
          title: t('forecast.history.optionalExpense'),
          description: `${formatDateForDisplay(expense.dateTime, intlLocale)} · ${formatAmount(expense.amount, intlLocale)}${expense.note ? ` · ${expense.note}` : ''}`,
          timestamp: expense.dateTime,
        })),
        ...checkpoints.flatMap((checkpoint) => {
          if (
            checkpoint.recurrence !== 'none' ||
            !checkpoint.date ||
            (checkpoint.status !== 'completed' && checkpoint.status !== 'skipped')
          ) {
            return []
          }

          return [{
            id: checkpoint.id,
            undoEntity: 'financialCheckpoints' as const,
            title: t('forecast.history.checkpointOccurrence'),
            description: t('forecast.history.checkpointOccurrenceDescription', {
              amount: formatAmount(checkpoint.amount, intlLocale),
              occurrenceDate: formatDateForDisplay(checkpoint.date, intlLocale),
              resolvedDate: formatDateForDisplay(checkpoint.resolvedAt ?? checkpoint.updatedAt, intlLocale),
              status: t(`enum.status.${checkpoint.status}`),
              title: checkpoint.title,
            }),
            timestamp: checkpoint.resolvedAt ?? checkpoint.updatedAt,
          }]
        }),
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
    [balanceCorrections, cashMovements, checkpointLookup, checkpoints, dailyCheckIns, intlLocale, occurrenceResolutions, optionalExpenses, t],
  )

  if (recentHistory.length === 0) {
    return <p>{t('forecast.history.none')}</p>
  }

  return (
    <ul className="plain-list">
      {recentHistory.map((item) => {
        const undoIndex = undoIndexByEntity.get(`${item.undoEntity}:${item.id}`)
        const isInUndoStack = undoIndex !== undefined
        const canUndo = undoIndex === 0

        return (
          <li className="history-row" key={`${item.undoEntity}:${item.id}`}>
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
  )
}
