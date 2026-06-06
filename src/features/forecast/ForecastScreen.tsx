import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { Screen } from '@/shared/ui/Screen'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatCurrency } from '@/shared/lib/format'
import { formatDateForDisplay } from '@/shared/lib/date'

interface HistoryItem {
  id: string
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
  const { intlLocale, t } = useI18n()
  const historyCurrency = settings?.currency ?? 'EUR'

  const checkpointLookup = useMemo(
    () => new Map(checkpoints.map((checkpoint) => [checkpoint.id, checkpoint])),
    [checkpoints],
  )
  const recentHistory = useMemo<HistoryItem[]>(
    () =>
      [
        ...dailyCheckIns.map((checkIn) => ({
          id: checkIn.id,
          title: t('forecast.history.dailyCheckIn'),
          description: `${formatDateForDisplay(checkIn.date, intlLocale)} · ${t(`enum.checkInStatus.${checkIn.status}`)} · ${t('forecast.history.estimatedSpend', { amount: formatCurrency(checkIn.estimatedSpendAmount, historyCurrency, intlLocale) })}`,
          timestamp: checkIn.recordedAt,
        })),
        ...balanceCorrections.map((correction) => ({
          id: correction.id,
          title: t('forecast.history.balanceCorrection'),
          description: `${formatDateForDisplay(correction.dateTime, intlLocale)} · ${correction.reason} · ${formatCurrency(correction.amount, historyCurrency, intlLocale)}`,
          timestamp: correction.dateTime,
        })),
        ...optionalExpenses.map((expense) => ({
          id: expense.id,
          title: t('forecast.history.optionalExpense'),
          description: `${formatDateForDisplay(expense.dateTime, intlLocale)} · ${formatCurrency(expense.amount, historyCurrency, intlLocale)}${expense.note ? ` · ${expense.note}` : ''}`,
          timestamp: expense.dateTime,
        })),
      ].sort((left, right) => toTimestamp(right.timestamp) - toTimestamp(left.timestamp)).slice(0, 10),
    [balanceCorrections, dailyCheckIns, historyCurrency, intlLocale, optionalExpenses, t],
  )

  if (status === 'loading' || status === 'idle') {
    return <div className="card">{t('common.loadingForecast')}</div>
  }

  if (!snapshot || !settings) {
    return <div className="card">{t('forecast.empty')}</div>
  }

  const visibleDays = snapshot.forecast.slice(0, 21)

  return (
    <Screen
      title={t('screen.forecast.title')}
      subtitle={t('screen.forecast.subtitle')}
      aside={<Link className="ghost-button" to="/">{t('nav.today')}</Link>}
    >
      <section className="card-grid">
        <article className="card">
          <p className="eyebrow">{t('forecast.windowEnd')}</p>
          <h3>{formatDateForDisplay(snapshot.planningWindow.endDate, intlLocale)}</h3>
          <p>{snapshot.planningWindow.mode}</p>
        </article>
        <article className="card">
          <p className="eyebrow">{t('forecast.firstRiskyDay')}</p>
          <h3>{snapshot.firstRiskyDate ? formatDateForDisplay(snapshot.firstRiskyDate, intlLocale) : t('common.none')}</h3>
          <p>{t(`enum.riskLevel.${snapshot.riskLevel}`)}</p>
        </article>
      </section>

      <article className="card">
        <p className="eyebrow">{t('forecast.projection')}</p>
        <ul className="plain-list">
          {visibleDays.map((day) => (
            <li className={day.isRisky ? 'timeline-row timeline-row--danger' : 'timeline-row'} key={day.date}>
              <strong>{formatDateForDisplay(day.date, intlLocale)}</strong>
              <span>{formatCurrency(day.endingBalance, settings.currency, intlLocale)}</span>
              <span>
                {day.inflowsTotal > 0 ? `+${formatCurrency(day.inflowsTotal, settings.currency, intlLocale)} ` : ''}
                {day.outflowsTotal > 0 ? `-${formatCurrency(day.outflowsTotal, settings.currency, intlLocale)} ` : ''}
                {day.optionalExpensesTotal > 0 ? `-${formatCurrency(day.optionalExpensesTotal, settings.currency, intlLocale)} ` : ''}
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
        <p className="eyebrow">{t('forecast.history.title')}</p>
        {recentHistory.length === 0 ? (
          <p>{t('forecast.history.none')}</p>
        ) : (
          <ul className="plain-list">
            {recentHistory.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </Screen>
  )
}
