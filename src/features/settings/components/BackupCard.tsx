import type { BackupCardProps } from '@/features/settings/settings-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

export function BackupCard({
  exportedJson,
  importJson,
  onExport,
  onImportJsonChange,
  onImportSubmit,
  pendingAction,
}: BackupCardProps) {
  const { t } = useI18n()

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.backup.eyebrow')}</p>
      <h3>{t('settings.backup.title')}</h3>
      <p>{t('settings.backup.copy')}</p>
      <div className="action-row">
        <button className="action-button" disabled={pendingAction === 'backup-export'} onClick={() => void onExport()} type="button">
          {pendingAction === 'backup-export' ? t('common.preparing') : t('settings.backup.export')}
        </button>
      </div>
      {exportedJson ? (
        <label className="field">
          <span>{t('settings.backup.exportedJson')}</span>
          <textarea className="code-textarea" readOnly value={exportedJson} />
        </label>
      ) : null}
      <form className="inline-form" onSubmit={(event) => void onImportSubmit(event)}>
        <label className="field field--full">
          <span>{t('settings.backup.pasteJson')}</span>
          <textarea
            className="code-textarea"
            name="importJson"
            onChange={(event) => onImportJsonChange(event.target.value)}
            placeholder={t('settings.backup.placeholder')}
            value={importJson}
          />
        </label>
        <div className="form-actions">
          <button className="action-button action-button--secondary" disabled={pendingAction === 'backup-import'} type="submit">
            {pendingAction === 'backup-import' ? t('common.importing') : t('settings.backup.import')}
          </button>
        </div>
      </form>
    </article>
  )
}
