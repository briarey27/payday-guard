import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import type { Settings } from '@/domain/types'
import { formatCurrency } from '@/shared/lib/format'

function getRiskTitle(snapshot: CalculationSnapshot) {
  if (snapshot.riskLevel === 'safe') {
    return 'You still have room to spend carefully.'
  }

  if (snapshot.riskLevel === 'warning') {
    return 'This period is tight.'
  }

  return 'You are already past the safe line.'
}

function getRiskSummary(snapshot: CalculationSnapshot, settings: Settings) {
  if (snapshot.riskLevel === 'safe') {
    return `You have ${formatCurrency(snapshot.freeCashBeforeNextIncome, settings.currency)} left before the next income boundary.`
  }

  if (snapshot.riskLevel === 'warning') {
    return snapshot.warningReasons[0] ?? 'Your daily room is getting very small.'
  }

  return snapshot.warningReasons[0] ?? 'Planned spending already breaks the protected money window.'
}

interface TodayRiskBannerProps {
  settings: Settings
  snapshot: CalculationSnapshot
}

export function TodayRiskBanner({ settings, snapshot }: TodayRiskBannerProps) {
  return (
    <article className={`card risk-banner risk-banner--${snapshot.riskLevel}`}>
      <p className="eyebrow">Risk check</p>
      <h3>{getRiskTitle(snapshot)}</h3>
      <p>{getRiskSummary(snapshot, settings)}</p>
      {snapshot.warningReasons.length > 1 ? (
        <ul className="list">
          {snapshot.warningReasons.slice(1).map((reason) => (
            <li className="list__item list__item--stacked" key={reason}>
              {reason}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  )
}
