import type { AppLocale, AppTheme } from '@/domain/types'
import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Button } from '@/shared/ui/Button'
import { Radio, RadioGroup } from '@/shared/ui/RadioGroup'
import { Select } from '@/shared/ui/Select'
import { Stack } from '@/shared/ui/Stack'
import { Surface } from '@/shared/ui/Surface'
import { Eyebrow, Typography } from '@/shared/ui/Typography'

import styles from '../SettingsScreen.module.css'

interface SettingsPreferencesFormProps {
  i18n: SettingsScreenController['i18n']
  onboarding?: boolean
  settingsForm: SettingsScreenController['settingsForm']
  showCalculationMode?: boolean
}

export function SettingsPreferencesForm({
  i18n,
  onboarding = false,
  settingsForm,
  showCalculationMode = true,
}: SettingsPreferencesFormProps) {
  const { t } = i18n
  const draft = settingsForm.draft

  if (!draft) {
    return null
  }

  return (
    <Surface
      as="form"
      className={styles.preferencesCard}
      padding={onboarding ? 'none' : 'sm'}
      radius={onboarding ? 'none' : 'lg'}
      tone={onboarding ? 'default' : 'soft'}
      onSubmit={settingsForm.submit}
    >
      {onboarding ? (
        <div className={styles.preferencesIntro}>
          <Eyebrow>{t('guidance.preferences.eyebrow')}</Eyebrow>
        </div>
      ) : null}

      <Select
        label={t('language.label')}
        value={draft.locale}
        onChange={(event) => settingsForm.updateDraft({ locale: event.target.value as AppLocale })}
        options={[
          { label: t('language.en'), value: 'en' },
          { label: t('language.ru'), value: 'ru' },
        ]}
      />

      <RadioGroup className={styles.themeChoices} legend={t('settings.theme.label')}>
        {(['light', 'dark'] as const).map((theme) => (
          <Radio
            checked={draft.theme === theme}
            key={theme}
            label={t(`settings.theme.${theme}`)}
            name="theme"
            value={theme}
            onChange={(event) => settingsForm.updateDraft({ theme: event.target.value as AppTheme })}
          />
        ))}
      </RadioGroup>

      {onboarding || !showCalculationMode ? null : (
        <RadioGroup legend={t('settings.calculationMode.label')}>
          <Radio
            checked={draft.calculationMode === 'simple'}
            label={(
              <Stack gap="none">
                <Typography as="strong" weight="semibold">{t('settings.calculationMode.simple')}</Typography>
                <Typography as="small" size="caption" tone="muted">{t('settings.calculationMode.simpleDescription')}</Typography>
              </Stack>
            )}
            name="calculation-mode"
            value="simple"
            onChange={() => settingsForm.updateDraft({ calculationMode: 'simple' })}
          />
          <Radio
            checked={draft.calculationMode === 'detailed'}
            label={(
              <Stack gap="none">
                <Typography as="strong" weight="semibold">{t('settings.calculationMode.detailed')}</Typography>
                <Typography as="small" size="caption" tone="muted">{t('settings.calculationMode.detailedDescription')}</Typography>
              </Stack>
            )}
            name="calculation-mode"
            value="detailed"
            onChange={() => settingsForm.updateDraft({ calculationMode: 'detailed' })}
          />
        </RadioGroup>
      )}

      <Button size="sm" type="submit">
        <Typography as="span" size="caption" tone="inverse" weight="semibold">
          {t(onboarding ? 'guidance.preferences.continue' : 'settings.preferences.save')}
        </Typography>
      </Button>
    </Surface>
  )
}
