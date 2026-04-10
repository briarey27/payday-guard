import { useAppStore } from '@/app/state/app-store'
import { formatCurrency } from '@/shared/lib/format'
import { Screen } from '@/shared/ui/Screen'

export function ForecastScreen() {
  const snapshot = useAppStore((state) => state.snapshot)
  const settings = useAppStore((state) => state.settings)

  return (
    <Screen subtitle="Outlook" title="Forecast" aside={null}>
      <article className="card">
        <h3>35-day projection</h3>
        {snapshot === null || settings === null ? (
          <p>Forecast becomes available after local data is loaded.</p>
        ) : (
          <ul className="list">
            {snapshot.forecast.slice(0, 10).map((day) => (
              <li className="list__item" key={day.date}>
                <span>{day.date}</span>
                <span>{formatCurrency(day.endingBalance, settings.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </Screen>
  )
}
