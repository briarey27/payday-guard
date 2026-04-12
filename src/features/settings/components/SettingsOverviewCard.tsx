import type { SettingsOverviewCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatCurrency } from '@/shared/lib/format'

export function SettingsOverviewCard({
  actionErrorMessage,
  expensesCount,
  incomesCount,
  notice,
  obligationsCount,
  settings,
}: SettingsOverviewCardProps) {
  const { t } = useI18n()

  return (
    <article className="card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{t('settings.overview.eyebrow')}</p>
          <h3>{t('settings.overview.title')}</h3>
        </div>
        <div className="stats-inline">
          <span>{t('settings.overview.incomes', { count: incomesCount })}</span>
          <span>{t('settings.overview.obligations', { count: obligationsCount })}</span>
          <span>{t('settings.overview.expenses', { count: expensesCount })}</span>
        </div>
      </div>
      <dl className="definition-list">
        <div>
          <dt>{t('settings.overview.currency')}</dt>
          <dd>{settings.currency}</dd>
        </div>
        <div>
          <dt>{t('settings.overview.language')}</dt>
          <dd>{t(`language.${settings.locale}`)}</dd>
        </div>
        <div>
          <dt>{t('settings.overview.reserveBuffer')}</dt>
          <dd>{formatCurrency(settings.reserveBuffer, settings.currency)}</dd>
        </div>
        <div>
          <dt>{t('settings.overview.forecastHorizon')}</dt>
          <dd>{t('settings.overview.days', { count: settings.forecastHorizonDays })}</dd>
        </div>
        <div>
          <dt>{t('settings.overview.lowDailyThreshold')}</dt>
          <dd>{formatCurrency(settings.lowDailyThreshold, settings.currency)}</dd>
        </div>
      </dl>
      {notice ? <p className="form-message">{notice}</p> : null}
      {actionErrorMessage ? <p className="form-message form-message--error">{actionErrorMessage}</p> : null}
    </article>
  )
}
