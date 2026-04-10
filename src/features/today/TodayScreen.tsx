import { useEffect } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { formatCurrency } from '@/shared/lib/format'
import { Screen } from '@/shared/ui/Screen'

function StatusMessage({ message }: { message: string }) {
  return <div className="card">{message}</div>
}

export function TodayScreen() {
  const initialize = useAppStore((state) => state.initialize)
  const refresh = useAppStore((state) => state.refresh)
  const snapshot = useAppStore((state) => state.snapshot)
  const status = useAppStore((state) => state.status)
  const settings = useAppStore((state) => state.settings)
  const errorMessage = useAppStore((state) => state.errorMessage)

  useEffect(() => {
    if (status === 'idle') {
      void initialize()
    }
  }, [initialize, status])

  if (status === 'loading' || settings === null || snapshot === null) {
    return (
      <Screen subtitle="Today" title="Safe spending" aside={null}>
        <StatusMessage message="Loading local budget data..." />
      </Screen>
    )
  }

  if (status === 'error') {
    return (
      <Screen subtitle="Today" title="Safe spending" aside={null}>
        <StatusMessage message={errorMessage ?? 'Unable to load the app state.'} />
      </Screen>
    )
  }

  return (
    <Screen
      subtitle="Today"
      title="Safe spending"
      aside={
        <button className="ghost-button" onClick={() => void refresh()} type="button">
          Refresh
        </button>
      }
    >
      <article className="hero-card">
        <p className="hero-card__label">Safe to spend today</p>
        <p className="hero-card__value">{formatCurrency(snapshot.dailySafeToSpend, settings.currency)}</p>
        <p className={`risk-pill risk-pill--${snapshot.riskLevel}`}>{snapshot.riskLevel}</p>
      </article>

      <div className="card-grid">
        <article className="card">
          <h3>Current balance</h3>
          <p>{formatCurrency(snapshot.currentBalance, settings.currency)}</p>
        </article>
        <article className="card">
          <h3>Protected money</h3>
          <p>{formatCurrency(snapshot.protectedBeforeNextIncome, settings.currency)}</p>
        </article>
        <article className="card">
          <h3>Free cash</h3>
          <p>{formatCurrency(snapshot.freeCashBeforeNextIncome, settings.currency)}</p>
        </article>
        <article className="card">
          <h3>Next income</h3>
          <p>{snapshot.nextIncomeDate ?? 'No future income'}</p>
        </article>
      </div>

      <article className="card">
        <h3>Upcoming mandatory payments</h3>
        {snapshot.protectedObligations.length === 0 ? (
          <p>No protected obligations before the next income boundary.</p>
        ) : (
          <ul className="list">
            {snapshot.protectedObligations.map((obligation) => (
              <li className="list__item" key={obligation.id}>
                <span>{obligation.title}</span>
                <span>
                  {obligation.dueDate} · {formatCurrency(obligation.amount, settings.currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </article>

      {snapshot.warningReasons.length > 0 ? (
        <article className="card card--warning">
          <h3>Why this needs attention</h3>
          <ul className="list">
            {snapshot.warningReasons.map((reason) => (
              <li className="list__item" key={reason}>
                {reason}
              </li>
            ))}
          </ul>
        </article>
      ) : null}
    </Screen>
  )
}
