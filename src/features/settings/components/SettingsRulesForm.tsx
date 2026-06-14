import type { AppLocale } from '@/domain/types'
import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'

import styles from '../SettingsScreen.module.css'

interface SettingsRulesFormProps {
  i18n: SettingsScreenController['i18n']
  settingsForm: SettingsScreenController['settingsForm']
}

export function SettingsRulesForm({ i18n, settingsForm }: SettingsRulesFormProps) {
  const { t } = i18n
  const draft = settingsForm.draft

  if (!draft) {
    return null
  }

  return (
    <form className={`card ${styles.formGrid}`} onSubmit={settingsForm.submit}>
      <p className="eyebrow">{t('settings.rules')}</p>
      <h3>{t('settings.rulesTitle')}</h3>
      <label>
        {t('language.label')}
        <select value={draft.locale} onChange={(event) => settingsForm.updateDraft({ locale: event.target.value as AppLocale })}>
          <option value="en">{t('language.en')}</option>
          <option value="ru">{t('language.ru')}</option>
        </select>
      </label>
      <label>
        {t('settings.activeTarget')}
        <select value={draft.activePlanningTargetId} onChange={(event) => settingsForm.updateDraft({ activePlanningTargetId: event.target.value })}>
          <option value="">{t('settings.targetNextIncome')}</option>
          {settingsForm.targetOptions.map((checkpoint) => (
            <option key={checkpoint.id} value={checkpoint.id}>{checkpoint.title}</option>
          ))}
        </select>
      </label>
      <label>
        {t('settings.reserveBuffer')}
        <input value={draft.reserveBuffer} inputMode="decimal" onChange={(event) => settingsForm.updateDraft({ reserveBuffer: event.target.value })} />
      </label>
      <label>
        {t('settings.lowDailyThreshold')}
        <input value={draft.lowDailyThreshold} inputMode="decimal" onChange={(event) => settingsForm.updateDraft({ lowDailyThreshold: event.target.value })} />
      </label>
      <label>
        {t('settings.forecastHorizonDays')}
        <input value={draft.forecastHorizonDays} inputMode="numeric" onChange={(event) => settingsForm.updateDraft({ forecastHorizonDays: event.target.value })} />
      </label>
      <label>
        {t('settings.missedCheckInGraceDays')}
        <input value={draft.missedCheckInGraceDays} inputMode="numeric" onChange={(event) => settingsForm.updateDraft({ missedCheckInGraceDays: event.target.value })} />
      </label>
      <label className={styles.inlineField}>
        <input
          checked={draft.includeTodayAsSpendDay}
          type="checkbox"
          onChange={(event) => settingsForm.updateDraft({ includeTodayAsSpendDay: event.target.checked })}
        />
        {t('settings.includeTodayAsSpendDay')}
      </label>
      <button className="action-button" type="submit">{t('settings.saveSettings')}</button>
    </form>
  )
}
