import { useRef } from 'react'

import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'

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
      <p className="eyebrow">{t('settings.backup.eyebrow')}</p>
      <h3>{t('settings.backup.title')}</h3>
      <div className={styles.inlineActions}>
        <button className="ghost-button" type="button" onClick={() => void backup.exportBackup()}>{t('settings.backup.export')}</button>
        <button className="action-button" type="button" onClick={() => backupFileInputRef.current?.click()}>{t('settings.backup.import')}</button>
      </div>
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
