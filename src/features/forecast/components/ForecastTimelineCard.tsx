import type { ForecastTimelineViewModel } from '@/features/forecast/forecast-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatCurrency } from '@/shared/lib/format'

interface ForecastTimelineCardProps {
  viewModel: ForecastTimelineViewModel
}

export function ForecastTimelineCard({ viewModel }: ForecastTimelineCardProps) {
  const { t } = useI18n()

  function formatDayChange(value: number) {
    if (value === 0) {
      return `${t('forecast.timeline.noChange')} · ${formatCurrency(0, viewModel.currency)}`
    }

    const prefix = value > 0 ? '+' : '-'
    return `${prefix}${formatCurrency(Math.abs(value), viewModel.currency)}`
  }

  return (
    <article className="card">
      <p className="eyebrow">{t('forecast.timeline.eyebrow')}</p>
      <h3>{t('forecast.timeline.title')}</h3>
      <ul className="timeline-list">
        {viewModel.days.map((day) => (
          <li className={`timeline-item timeline-item--${day.tone}`} key={day.date}>
            <div className="timeline-item__header">
              <div>
                <strong>{formatDateForDisplay(day.date)}</strong>
                <p className="muted-copy">{formatDayChange(day.netChange)}</p>
              </div>
              <div className="timeline-item__balance">
                <strong>{formatCurrency(day.endingBalance, viewModel.currency)}</strong>
                <p className="muted-copy">
                  {t('forecast.timeline.from', {
                    amount: formatCurrency(day.startingBalance, viewModel.currency),
                  })}
                </p>
              </div>
            </div>

            <div className="chip-row">
              {day.incomesTotal > 0 ? (
                <span className="event-chip event-chip--income">
                  {t('forecast.timeline.income', {
                    amount: formatCurrency(day.incomesTotal, viewModel.currency),
                  })}
                </span>
              ) : null}
              {day.obligationsTotal > 0 ? (
                <span className="event-chip event-chip--obligation">
                  {t('forecast.timeline.obligations', {
                    amount: formatCurrency(day.obligationsTotal, viewModel.currency),
                  })}
                </span>
              ) : null}
              {day.expensesTotal > 0 ? (
                <span className="event-chip event-chip--expense">
                  {t('forecast.timeline.expenses', {
                    amount: formatCurrency(day.expensesTotal, viewModel.currency),
                  })}
                </span>
              ) : null}
              {day.netChange === 0 ? <span className="event-chip">{t('forecast.timeline.quietDay')}</span> : null}
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
}
