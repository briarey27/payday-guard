import type { AppLocale, AppTheme } from '@/domain/types'
import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { Radio, RadioGroup } from '@/shared/ui/RadioGroup'
import { Select } from '@/shared/ui/Select'
import { Stack } from '@/shared/ui/Stack'
import { Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow, Typography } from '@/shared/ui/Typography'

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

  return (
    <Surface
      as="form"
      className={styles.preferencesCard}
      elevation={onboarding ? 'none' : 'elevated'}
      padding={onboarding ? 'none' : 'md'}
      radius={onboarding ? 'none' : 'lg'}
      tone={onboarding ? 'default' : 'soft'}
      onSubmit={settingsForm.submit}
    >
      <div className={styles.preferencesIntro}>
        <Stack gap="xs">
          <Eyebrow>{t(onboarding ? 'guidance.preferences.eyebrow' : 'settings.preferences.eyebrow')}</Eyebrow>
          {onboarding ? null : (
            <Typography as="h3" size="title" weight="bold">{t('settings.preferences.title')}</Typography>
          )}
        </Stack>
        <Badge>{t('settings.preferences.localOnly')}</Badge>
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

      <RadioGroup legend={t('settings.theme.label')}>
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

      {onboarding ? null : (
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

      <Button type="submit">
        <Typography as="span" tone="inverse" weight="semibold">
          {t(onboarding ? 'guidance.preferences.continue' : 'settings.preferences.save')}
        </Typography>
      </Button>
    </Surface>
  )
}
