import { getLanguageOptions, getRoundingModeOptions } from '@/features/settings/options'
import type { RuleSettingsCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

export function RuleSettingsCard({
  onSubmit,
  pendingAction,
  settings,
  settingsFormKey,
}: RuleSettingsCardProps) {
  const { t } = useI18n()
  const languageOptions = getLanguageOptions(t)
  const roundingModeOptions = getRoundingModeOptions(t)

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.rules.eyebrow')}</p>
      <h3>{t('settings.rules.title')}</h3>
      <form className="inline-form" key={settingsFormKey} onSubmit={(event) => void onSubmit(event)}>
        <label className="field">
          <span>{t('fields.currencyCode')}</span>
          <input defaultValue={settings.currency} maxLength={3} name="currency" placeholder="USD" type="text" />
        </label>
        <label className="field">
          <span>{t('fields.roundingMode')}</span>
          <select defaultValue={settings.roundingMode} name="roundingMode">
            {roundingModeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('fields.reserveBuffer')}</span>
          <input defaultValue={settings.reserveBuffer} min="0" name="reserveBuffer" step="1" type="number" />
        </label>
        <label className="field">
          <span>{t('fields.forecastHorizon')}</span>
          <input
            defaultValue={settings.forecastHorizonDays}
            min="1"
            name="forecastHorizonDays"
            step="1"
            type="number"
          />
        </label>
        <label className="field">
          <span>{t('fields.lowDailyThreshold')}</span>
          <input
            defaultValue={settings.lowDailyThreshold}
            min="0"
            name="lowDailyThreshold"
            step="1"
            type="number"
          />
        </label>
        <label className="field">
          <span>{t('language.label')}</span>
          <select defaultValue={settings.locale} name="locale">
            {languageOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field field--checkbox">
          <input defaultChecked={settings.includeTodayInDivision} name="includeTodayInDivision" type="checkbox" />
          <span>{t('settings.rules.includeToday')}</span>
        </label>
        <div className="form-actions">
          <button className="action-button" disabled={pendingAction === 'settings'} type="submit">
            {pendingAction === 'settings' ? t('common.saving') : t('settings.rules.save')}
          </button>
        </div>
      </form>
    </article>
  )
}
