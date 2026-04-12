import { type FormEvent, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { type NoticeSetter, type RunManagedAction } from '@/features/settings/hooks/shared'
import { useI18n } from '@/shared/i18n/useI18n'

interface UseSettingsBackupParams {
  runManagedAction: RunManagedAction
  setNotice: NoticeSetter
}

export function useSettingsBackup({ runManagedAction, setNotice }: UseSettingsBackupParams) {
  const { t } = useI18n()
  const exportBackupJson = useAppStore(appStoreSelectors.exportBackupJson)
  const importBackupJson = useAppStore(appStoreSelectors.importBackupJson)

  const [importJson, setImportJson] = useState('')
  const [exportedJson, setExportedJson] = useState('')

  async function handleBackupExport() {
    await runManagedAction(
      'backup-export',
      async () => {
        const json = await exportBackupJson()
        setExportedJson(json)
      },
      t('message.backupExportReady'),
    )
  }

  async function handleBackupImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!importJson.trim()) {
      setNotice(t('message.backupPasteRequired'))
      return
    }

    await runManagedAction(
      'backup-import',
      async () => {
        await importBackupJson(importJson)
        setImportJson('')
        setExportedJson('')
      },
      t('message.backupImported'),
    )
  }

  return {
    exportedJson,
    handleBackupExport,
    handleBackupImport,
    importJson,
    setImportJson,
  }
}
