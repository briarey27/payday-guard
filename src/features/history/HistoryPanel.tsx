import { useMemo } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { HistoryUndoEntity } from '@/domain/types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { IconButton } from '@/shared/ui/IconButton'
import { Surface } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'

import styles from './HistoryPanel.module.css'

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
  const categories = useAppStore(appStoreSelectors.categories)
  const optionalExpenses = useAppStore(appStoreSelectors.optionalExpenses)
  const occurrenceResolutions = useAppStore(appStoreSelectors.checkpointOccurrenceResolutions)
  const historyUndoEntries = useAppStore(appStoreSelectors.historyUndoEntries)
  const undoLastHistoryAction = useAppStore(appStoreSelectors.undoLastHistoryAction)
  const isSaving = useAppStore(appStoreSelectors.isSaving)
  const { intlLocale, t, translateCategoryName } = useI18n()

  const checkpointLookup = useMemo(
    () => new Map(checkpoints.map((checkpoint) => [checkpoint.id, checkpoint])),
    [checkpoints],
  )
  const categoryLookup = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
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
          title: t(
            movement.borrowingRepaymentCheckpointId
              ? 'forecast.history.cashMovement.borrowing'
              : movement.fundingSource === 'financial_protection'
                ? 'forecast.history.cashMovement.financialProtection'
                : `forecast.history.cashMovement.${movement.direction}`,
          ),
          description: `${formatDateForDisplay(movement.dateTime, intlLocale)} · ${movement.direction === 'inflow' ? '+' : '−'}${formatAmount(movement.amount, intlLocale)}${movement.note ? ` · ${movement.note}` : ''}`,
          timestamp: movement.dateTime,
        })),
        ...optionalExpenses.map((expense) => ({
          id: expense.id,
          undoEntity: 'optionalExpenses' as const,
          title: t('forecast.history.optionalExpense'),
          description: [
            formatDateForDisplay(expense.date ?? expense.dateTime, intlLocale),
            formatAmount(expense.amount, intlLocale),
            expense.categoryId && categoryLookup.has(expense.categoryId)
              ? translateCategoryName(categoryLookup.get(expense.categoryId)!)
              : null,
            expense.note,
          ].filter(Boolean).join(' · '),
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

          const isGoalContribution = resolution.resolutionKind === 'goal_contribution'

          return [{
            id: resolution.id,
            undoEntity: 'checkpointOccurrenceResolutions' as const,
            title: t(isGoalContribution
              ? 'forecast.history.goalContribution'
              : 'forecast.history.checkpointOccurrence'),
            description: t(isGoalContribution
              ? 'forecast.history.goalContributionDescription'
              : 'forecast.history.checkpointOccurrenceDescription', {
              amount: formatAmount(resolution.amount ?? checkpoint.amount, intlLocale),
              occurrenceDate: formatDateForDisplay(
                isGoalContribution
                  ? resolution.plannedDate ?? resolution.occurrenceDate
                  : resolution.occurrenceDate,
                intlLocale,
              ),
              resolvedDate: formatDateForDisplay(resolution.resolvedAt, intlLocale),
              status: t(`enum.status.${resolution.status}`),
              title: checkpoint.title,
            }),
            timestamp: resolution.resolvedAt,
          }]
        }),
      ].sort((left, right) => toTimestamp(right.timestamp) - toTimestamp(left.timestamp)).slice(0, 10),
    [balanceCorrections, cashMovements, categoryLookup, checkpointLookup, checkpoints, dailyCheckIns, intlLocale, occurrenceResolutions, optionalExpenses, t, translateCategoryName],
  )

  if (recentHistory.length === 0) {
    return <Typography tone="muted">{t('forecast.history.none')}</Typography>
  }

  return (
    <ul className={styles.list}>
      {recentHistory.map((item) => {
        const undoIndex = undoIndexByEntity.get(`${item.undoEntity}:${item.id}`)
        const isInUndoStack = undoIndex !== undefined
        const canUndo = undoIndex === 0

        return (
          <li className={styles.item} key={`${item.undoEntity}:${item.id}`}>
            <Surface className={styles.row} padding="sm" radius="md" tone="soft">
              <div className={styles.content}>
                <Typography as="strong" weight="semibold">{item.title}</Typography>
                <Typography as="span" size="caption" tone="muted">{item.description}</Typography>
              </div>
            {isInUndoStack ? (
              <IconButton
                disabled={!canUndo || isSaving}
                label={canUndo ? t('forecast.history.undoItem') : t('forecast.history.undoItemLocked')}
                name="undo"
                size="sm"
                title={canUndo ? t('forecast.history.undoItem') : t('forecast.history.undoItemLocked')}
                onClick={() => void undoLastHistoryAction()}
              />
            ) : null}
            </Surface>
          </li>
        )
      })}
    </ul>
  )
}
