import { useRef } from 'react'

import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Button } from '@/shared/ui/Button'
import { FileInput } from '@/shared/ui/FileInput'
import { Card } from '@/shared/ui/Surface'
import { Eyebrow, Typography } from '@/shared/ui/Typography'

import styles from '../SettingsScreen.module.css'

interface SettingsBackupPanelProps {
  backup: SettingsScreenController['backup']
  i18n: SettingsScreenController['i18n']
}

export function SettingsBackupPanel({ backup, i18n }: SettingsBackupPanelProps) {
  const { t } = i18n
  const backupFileInputRef = useRef<HTMLInputElement>(null)

  return (
    <Card className={styles.formGrid} tone="soft">
      <Eyebrow>{t('settings.backup.eyebrow')}</Eyebrow>
      <Typography as="h3" size="title" weight="bold">{t('settings.backup.title')}</Typography>
      <div className={styles.inlineActions}>
        <Button size="sm" variant="ghost" onClick={() => void backup.exportBackup()}>
          <Typography as="span" size="caption" weight="semibold">{t('settings.backup.export')}</Typography>
        </Button>
        <Button size="sm" onClick={() => backupFileInputRef.current?.click()}>
          <Typography as="span" size="caption" tone="inverse" weight="semibold">{t('settings.backup.import')}</Typography>
        </Button>
      </div>
      <Typography tone="muted">{t('settings.backup.csvDescription')}</Typography>
      <Button fullWidth size="sm" variant="ghost" onClick={() => void backup.exportCsv()}>
        <Typography as="span" size="caption" weight="semibold">{t('settings.backup.exportCsv')}</Typography>
      </Button>
      <FileInput
        ref={backupFileInputRef}
        accept=".json,application/json"
        className={styles.visuallyHiddenControl}
        label={t('settings.backup.file')}
        onChange={(event) => void backup.importFile(event)}
      />
    </Card>
  )
}
