import type { ForecastTimelineViewModel } from '@/features/forecast/forecast-screen.types'
import { formatCurrency } from '@/shared/lib/format'

function formatDayChange(value: number, currency: string) {
  if (value === 0) {
    return `No change · ${formatCurrency(0, currency)}`
  }

  const prefix = value > 0 ? '+' : '-'
  return `${prefix}${formatCurrency(Math.abs(value), currency)}`
}

interface ForecastTimelineCardProps {
  viewModel: ForecastTimelineViewModel
}

export function ForecastTimelineCard({ viewModel }: ForecastTimelineCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Timeline</p>
      <h3>Daily ending balance</h3>
      <ul className="timeline-list">
        {viewModel.days.map((day) => (
          <li className={`timeline-item timeline-item--${day.tone}`} key={day.date}>
            <div className="timeline-item__header">
              <div>
                <strong>{day.date}</strong>
                <p className="muted-copy">{formatDayChange(day.netChange, viewModel.currency)}</p>
              </div>
              <div className="timeline-item__balance">
                <strong>{formatCurrency(day.endingBalance, viewModel.currency)}</strong>
                <p className="muted-copy">from {formatCurrency(day.startingBalance, viewModel.currency)}</p>
              </div>
            </div>

            <div className="chip-row">
              {day.incomesTotal > 0 ? (
                <span className="event-chip event-chip--income">Income {formatCurrency(day.incomesTotal, viewModel.currency)}</span>
              ) : null}
              {day.obligationsTotal > 0 ? (
                <span className="event-chip event-chip--obligation">
                  Obligations {formatCurrency(day.obligationsTotal, viewModel.currency)}
                </span>
              ) : null}
              {day.expensesTotal > 0 ? (
                <span className="event-chip event-chip--expense">Expenses {formatCurrency(day.expensesTotal, viewModel.currency)}</span>
              ) : null}
              {day.netChange === 0 ? <span className="event-chip">Quiet day</span> : null}
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
}
