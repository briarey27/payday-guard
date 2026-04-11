import { roundingModeOptions } from '@/features/settings/options'
import type { RuleSettingsCardProps } from '@/features/settings/settings-screen.types'

export function RuleSettingsCard({
  onSubmit,
  pendingAction,
  settings,
  settingsFormKey,
}: RuleSettingsCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Rules</p>
      <h3>Update local planning rules</h3>
      <form className="inline-form" key={settingsFormKey} onSubmit={(event) => void onSubmit(event)}>
        <label className="field">
          <span>Currency code</span>
          <input defaultValue={settings.currency} maxLength={3} name="currency" placeholder="USD" type="text" />
        </label>
        <label className="field">
          <span>Rounding mode</span>
          <select defaultValue={settings.roundingMode} name="roundingMode">
            {roundingModeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Reserve buffer</span>
          <input defaultValue={settings.reserveBuffer} min="0" name="reserveBuffer" step="1" type="number" />
        </label>
        <label className="field">
          <span>Forecast horizon</span>
          <input
            defaultValue={settings.forecastHorizonDays}
            min="1"
            name="forecastHorizonDays"
            step="1"
            type="number"
          />
        </label>
        <label className="field">
          <span>Low daily threshold</span>
          <input
            defaultValue={settings.lowDailyThreshold}
            min="0"
            name="lowDailyThreshold"
            step="1"
            type="number"
          />
        </label>
        <label className="field field--checkbox">
          <input defaultChecked={settings.includeTodayInDivision} name="includeTodayInDivision" type="checkbox" />
          <span>Include today in the spending window</span>
        </label>
        <div className="form-actions">
          <button className="action-button" disabled={pendingAction === 'settings'} type="submit">
            {pendingAction === 'settings' ? 'Saving...' : 'Save rules'}
          </button>
        </div>
      </form>
    </article>
  )
}
