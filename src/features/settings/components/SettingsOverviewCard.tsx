import type { SettingsOverviewCardProps } from '@/features/settings/settings-screen.types'
import { formatCurrency } from '@/shared/lib/format'

export function SettingsOverviewCard({
  actionErrorMessage,
  expensesCount,
  incomesCount,
  notice,
  obligationsCount,
  settings,
}: SettingsOverviewCardProps) {
  return (
    <article className="card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Local model</p>
          <h3>What this device is using right now</h3>
        </div>
        <div className="stats-inline">
          <span>{incomesCount} incomes</span>
          <span>{obligationsCount} obligations</span>
          <span>{expensesCount} expenses</span>
        </div>
      </div>
      <dl className="definition-list">
        <div>
          <dt>Currency</dt>
          <dd>{settings.currency}</dd>
        </div>
        <div>
          <dt>Reserve buffer</dt>
          <dd>{formatCurrency(settings.reserveBuffer, settings.currency)}</dd>
        </div>
        <div>
          <dt>Forecast horizon</dt>
          <dd>{settings.forecastHorizonDays} days</dd>
        </div>
        <div>
          <dt>Low daily threshold</dt>
          <dd>{formatCurrency(settings.lowDailyThreshold, settings.currency)}</dd>
        </div>
      </dl>
      {notice ? <p className="form-message">{notice}</p> : null}
      {actionErrorMessage ? <p className="form-message form-message--error">{actionErrorMessage}</p> : null}
    </article>
  )
}
