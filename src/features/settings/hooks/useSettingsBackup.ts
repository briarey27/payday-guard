import { type FormEvent, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { type NoticeSetter, type RunManagedAction } from '@/features/settings/hooks/shared'

interface UseSettingsBackupParams {
  runManagedAction: RunManagedAction
  setNotice: NoticeSetter
}

export function useSettingsBackup({ runManagedAction, setNotice }: UseSettingsBackupParams) {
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
      'Backup JSON is ready. Copy it somewhere safe.',
    )
  }

  async function handleBackupImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!importJson.trim()) {
      setNotice('Paste backup JSON before importing.')
      return
    }

    await runManagedAction(
      'backup-import',
      async () => {
        await importBackupJson(importJson)
        setImportJson('')
        setExportedJson('')
      },
      'Backup imported into local storage.',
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
