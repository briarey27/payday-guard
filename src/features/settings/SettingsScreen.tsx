import { useAppStore } from '@/app/state/app-store'
import { Screen } from '@/shared/ui/Screen'

export function SettingsScreen() {
  const settings = useAppStore((state) => state.settings)

  return (
    <Screen subtitle="Local rules" title="Settings" aside={null}>
      <article className="card">
        <h3>Engine defaults</h3>
        {settings === null ? (
          <p>Settings are not loaded yet.</p>
        ) : (
          <dl className="definition-list">
            <div>
              <dt>Currency</dt>
              <dd>{settings.currency}</dd>
            </div>
            <div>
              <dt>Reserve buffer</dt>
              <dd>{settings.reserveBuffer}</dd>
            </div>
            <div>
              <dt>Forecast horizon</dt>
              <dd>{settings.forecastHorizonDays} days</dd>
            </div>
            <div>
              <dt>Low daily threshold</dt>
              <dd>{settings.lowDailyThreshold}</dd>
            </div>
          </dl>
        )}
      </article>
    </Screen>
  )
}
