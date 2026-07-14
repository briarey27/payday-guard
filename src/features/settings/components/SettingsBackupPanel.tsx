import { useRef } from 'react'

import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Button } from '@/shared/ui/Button'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../SettingsScreen.module.css'

interface SettingsBackupPanelProps {
  backup: SettingsScreenController['backup']
  i18n: SettingsScreenController['i18n']
}

export function SettingsBackupPanel({ backup, i18n }: SettingsBackupPanelProps) {
  const { t } = i18n
  const backupFileInputRef = useRef<HTMLInputElement>(null)

  return (
    <article className={`card ${styles.formGrid}`}>
      <Eyebrow>{t('settings.backup.eyebrow')}</Eyebrow>
      <h3>{t('settings.backup.title')}</h3>
      <div className={styles.inlineActions}>
        <Button variant="ghost" onClick={() => void backup.exportBackup()}>{t('settings.backup.export')}</Button>
        <Button onClick={() => backupFileInputRef.current?.click()}>{t('settings.backup.import')}</Button>
      </div>
      <p className={styles.mutedCopy}>{t('settings.backup.csvDescription')}</p>
      <Button fullWidth variant="ghost" onClick={() => void backup.exportCsv()}>{t('settings.backup.exportCsv')}</Button>
      <input
        ref={backupFileInputRef}
        aria-label={t('settings.backup.file')}
        className={styles.srOnly}
        type="file"
        accept=".json,application/json"
        onChange={(event) => void backup.importFile(event)}
      />
    </article>
  )
}
