import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import type { Settings } from '@/domain/types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatCurrency } from '@/shared/lib/format'

interface TodayRiskBannerProps {
  settings: Settings
  snapshot: CalculationSnapshot
}

export function TodayRiskBanner({ settings, snapshot }: TodayRiskBannerProps) {
  const { localizeMessage, t } = useI18n()

  function getRiskTitle() {
    if (snapshot.riskLevel === 'safe') {
      return t('today.risk.title.safe')
    }

    if (snapshot.riskLevel === 'warning') {
      return t('today.risk.title.warning')
    }

    return t('today.risk.title.danger')
  }

  function getRiskSummary() {
    if (snapshot.riskLevel === 'safe') {
      return t('today.risk.summary.safe', {
        amount: formatCurrency(snapshot.freeCashBeforeNextIncome, settings.currency),
      })
    }

    if (snapshot.warningReasons[0]) {
      return localizeMessage(snapshot.warningReasons[0])
    }

    return snapshot.riskLevel === 'warning'
      ? t('today.risk.summary.warning')
      : t('today.risk.summary.danger')
  }

  return (
    <article className={`card risk-banner risk-banner--${snapshot.riskLevel}`}>
      <p className="eyebrow">{t('today.risk.eyebrow')}</p>
      <h3>{getRiskTitle()}</h3>
      <p>{getRiskSummary()}</p>
      {snapshot.warningReasons.length > 1 ? (
        <ul className="list">
          {snapshot.warningReasons.slice(1).map((reason) => (
            <li className="list__item list__item--stacked" key={reason}>
              {localizeMessage(reason)}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  )
}
