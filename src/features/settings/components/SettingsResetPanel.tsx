import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Surface'
import { Eyebrow } from '@/shared/ui/Typography'
import { Typography } from '@/shared/ui/Typography'

import styles from '../SettingsScreen.module.css'

interface SettingsResetPanelProps {
  i18n: SettingsScreenController['i18n']
  isSaving: boolean
  reset: SettingsScreenController['reset']
}

export function SettingsResetPanel({ i18n, isSaving, reset }: SettingsResetPanelProps) {
  const { t } = i18n

  return (
    <Card className={styles.formGrid} tone="soft">
      <Eyebrow>{t('settings.reset.eyebrow')}</Eyebrow>
      <Typography as="h3" size="title" weight="bold">{t('settings.reset.title')}</Typography>
      <Typography tone="muted">{t('settings.reset.description')}</Typography>
      <Button
        disabled={isSaving}
        size="sm"
        variant="danger"
        onClick={() => void reset.resetAppData()}
      >
        <Typography as="span" size="caption" tone="inverse" weight="semibold">{t('settings.reset.button')}</Typography>
      </Button>
    </Card>
  )
}
