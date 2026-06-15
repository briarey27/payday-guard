import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Button } from '@/shared/ui/Button'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../SettingsScreen.module.css'

interface SettingsResetPanelProps {
  i18n: SettingsScreenController['i18n']
  isSaving: boolean
  reset: SettingsScreenController['reset']
}

export function SettingsResetPanel({ i18n, isSaving, reset }: SettingsResetPanelProps) {
  const { t } = i18n

  return (
    <article className={`card ${styles.formGrid}`}>
      <Eyebrow>{t('settings.reset.eyebrow')}</Eyebrow>
      <h3>{t('settings.reset.title')}</h3>
      <p className={styles.mutedCopy}>{t('settings.reset.description')}</p>
      <Button
        disabled={isSaving}
        variant="danger"
        onClick={() => void reset.resetAppData()}
      >
        {t('settings.reset.button')}
      </Button>
    </article>
  )
}
