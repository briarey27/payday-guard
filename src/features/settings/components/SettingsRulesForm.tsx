import type { AppLocale } from '@/domain/types'
import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Button } from '@/shared/ui/Button'
import { Checkbox } from '@/shared/ui/Checkbox'
import { Select } from '@/shared/ui/Select'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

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
      <Eyebrow>{t('settings.rules')}</Eyebrow>
      <h3>{t('settings.rulesTitle')}</h3>
      <Select
        label={t('language.label')}
        value={draft.locale}
        onChange={(event) => settingsForm.updateDraft({ locale: event.target.value as AppLocale })}
        options={[
          { label: t('language.en'), value: 'en' },
          { label: t('language.ru'), value: 'ru' },
        ]}
      />
      <Select
        label={t('settings.activeTarget')}
        value={draft.activePlanningTargetId}
        onChange={(event) => settingsForm.updateDraft({ activePlanningTargetId: event.target.value })}
        options={[
          { label: t('settings.targetNextIncome'), value: '' },
          ...settingsForm.targetOptions.map((checkpoint) => ({
            label: checkpoint.title,
            value: checkpoint.id,
          })),
        ]}
      />
      <TextInput label={t('settings.reserveBuffer')} value={draft.reserveBuffer} inputMode="decimal" onChange={(event) => settingsForm.updateDraft({ reserveBuffer: event.target.value })} />
      <TextInput label={t('settings.lowDailyThreshold')} value={draft.lowDailyThreshold} inputMode="decimal" onChange={(event) => settingsForm.updateDraft({ lowDailyThreshold: event.target.value })} />
      <TextInput label={t('settings.forecastHorizonDays')} value={draft.forecastHorizonDays} inputMode="numeric" onChange={(event) => settingsForm.updateDraft({ forecastHorizonDays: event.target.value })} />
      <TextInput label={t('settings.missedCheckInGraceDays')} value={draft.missedCheckInGraceDays} inputMode="numeric" onChange={(event) => settingsForm.updateDraft({ missedCheckInGraceDays: event.target.value })} />
      <Checkbox
        checked={draft.includeTodayAsSpendDay}
        label={t('settings.includeTodayAsSpendDay')}
        onChange={(event) => settingsForm.updateDraft({ includeTodayAsSpendDay: event.target.checked })}
      />
      <Button type="submit">{t('settings.saveSettings')}</Button>
    </form>
  )
}
