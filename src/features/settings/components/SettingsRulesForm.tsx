import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Button } from '@/shared/ui/Button'
import { Checkbox } from '@/shared/ui/Checkbox'
import { TextInput } from '@/shared/ui/TextInput'
import { Typography } from '@/shared/ui/Typography'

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
    <form className={styles.advancedForm} onSubmit={settingsForm.submit}>
      <TextInput
        hint={t('settings.reserveBufferHint')}
        inputMode="decimal"
        label={t('settings.reserveBuffer')}
        value={draft.reserveBuffer}
        onChange={(event) => settingsForm.updateDraft({ reserveBuffer: event.target.value })}
      />
      <TextInput
        hint={t('settings.lowDailyThresholdHint')}
        inputMode="decimal"
        label={t('settings.lowDailyThreshold')}
        value={draft.lowDailyThreshold}
        onChange={(event) => settingsForm.updateDraft({ lowDailyThreshold: event.target.value })}
      />
      <TextInput
        hint={t('settings.forecastHorizonDaysHint')}
        inputMode="numeric"
        label={t('settings.forecastHorizonDays')}
        value={draft.forecastHorizonDays}
        onChange={(event) => settingsForm.updateDraft({ forecastHorizonDays: event.target.value })}
      />
      <TextInput
        hint={t('settings.missedCheckInGraceDaysHint')}
        inputMode="numeric"
        label={t('settings.missedCheckInGraceDays')}
        value={draft.missedCheckInGraceDays}
        onChange={(event) => settingsForm.updateDraft({ missedCheckInGraceDays: event.target.value })}
      />
      <div className={styles.ruleField}>
        <Checkbox
          checked={draft.includeTodayAsSpendDay}
          label={t('settings.includeTodayAsSpendDay')}
          onChange={(event) => settingsForm.updateDraft({ includeTodayAsSpendDay: event.target.checked })}
        />
        <Typography as="small" size="caption" tone="muted">
          {t('settings.includeTodayAsSpendDayHint')}
        </Typography>
      </div>
      <Button size="sm" type="submit">
        <Typography as="span" size="caption" tone="inverse" weight="semibold">{t('settings.saveSettings')}</Typography>
      </Button>
    </form>
  )
}
