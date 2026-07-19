import type { AppLocale, AppTheme } from '@/domain/types'
import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Button } from '@/shared/ui/Button'
import { Select } from '@/shared/ui/Select'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../SettingsScreen.module.css'

interface SettingsPreferencesFormProps {
  i18n: SettingsScreenController['i18n']
  onboarding?: boolean
  settingsForm: SettingsScreenController['settingsForm']
}

export function SettingsPreferencesForm({
  i18n,
  onboarding = false,
  settingsForm,
}: SettingsPreferencesFormProps) {
  const { t } = i18n
  const draft = settingsForm.draft

  if (!draft) {
    return null
  }

  const formClassName = onboarding
    ? styles.onboardingPreferencesForm
    : `card ${styles.preferencesCard}`

  return (
    <form className={formClassName} onSubmit={settingsForm.submit}>
      <div className={styles.preferencesIntro}>
        <div>
          <Eyebrow>{t(onboarding ? 'guidance.preferences.eyebrow' : 'settings.preferences.eyebrow')}</Eyebrow>
          {onboarding ? null : <h3>{t('settings.preferences.title')}</h3>}
        </div>
        <span>{t('settings.preferences.localOnly')}</span>
      </div>

      {onboarding ? null : (
        <TextInput
          autoComplete="name"
          label={t('settings.displayName')}
          maxLength={60}
          placeholder={t('settings.displayNamePlaceholder')}
          value={draft.displayName}
          onChange={(event) => settingsForm.updateDraft({ displayName: event.target.value })}
        />
      )}

      <Select
        label={t('language.label')}
        value={draft.locale}
        onChange={(event) => settingsForm.updateDraft({ locale: event.target.value as AppLocale })}
        options={[
          { label: t('language.en'), value: 'en' },
          { label: t('language.ru'), value: 'ru' },
        ]}
      />

      <fieldset className={styles.preferenceFieldset}>
        <legend>{t('settings.theme.label')}</legend>
        <div className={styles.themeOptions}>
          {(['light', 'dark'] as const).map((theme) => (
            <label className={styles.themeOption} key={theme}>
              <input
                checked={draft.theme === theme}
                name="theme"
                type="radio"
                value={theme}
                onChange={(event) => settingsForm.updateDraft({ theme: event.target.value as AppTheme })}
              />
              <span className={styles.themePreview} data-preview-theme={theme}>
                <i />
                <b>{t(`settings.theme.${theme}`)}</b>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {onboarding ? null : (
        <fieldset className={styles.preferenceFieldset}>
          <legend>{t('settings.calculationMode.label')}</legend>
          <div className={styles.modeOptions}>
            <label className={styles.modeOption}>
              <input
                checked={draft.calculationMode === 'simple'}
                name="calculation-mode"
                type="radio"
                value="simple"
                onChange={() => settingsForm.updateDraft({ calculationMode: 'simple' })}
              />
              <span>
                <strong>{t('settings.calculationMode.simple')}</strong>
                <small>{t('settings.calculationMode.simpleDescription')}</small>
              </span>
            </label>
            <label className={`${styles.modeOption} ${styles.modeOptionDisabled}`}>
              <input disabled name="calculation-mode" type="radio" value="detailed" />
              <span>
                <strong>{t('settings.calculationMode.detailed')}</strong>
                <small>{t('settings.calculationMode.detailedDescription')}</small>
              </span>
              <em>{t('settings.calculationMode.later')}</em>
            </label>
          </div>
        </fieldset>
      )}

      <Button type="submit">
        {t(onboarding ? 'guidance.preferences.continue' : 'settings.preferences.save')}
      </Button>
    </form>
  )
}
