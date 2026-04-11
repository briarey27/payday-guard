import type { BackupCardProps } from '@/features/settings/settings-screen.types'

export function BackupCard({
  exportedJson,
  importJson,
  onExport,
  onImportJsonChange,
  onImportSubmit,
  pendingAction,
}: BackupCardProps) {
  return (
    <article className="card">
      <p className="eyebrow">Backup</p>
      <h3>Export or import local JSON</h3>
      <p>Use this to move your local budget between devices or recover it later.</p>
      <div className="action-row">
        <button className="action-button" disabled={pendingAction === 'backup-export'} onClick={() => void onExport()} type="button">
          {pendingAction === 'backup-export' ? 'Preparing...' : 'Export backup'}
        </button>
      </div>
      {exportedJson ? (
        <label className="field">
          <span>Exported JSON</span>
          <textarea className="code-textarea" readOnly value={exportedJson} />
        </label>
      ) : null}
      <form className="inline-form" onSubmit={(event) => void onImportSubmit(event)}>
        <label className="field field--full">
          <span>Paste backup JSON</span>
          <textarea
            className="code-textarea"
            name="importJson"
            onChange={(event) => onImportJsonChange(event.target.value)}
            placeholder="Paste exported JSON here"
            value={importJson}
          />
        </label>
        <div className="form-actions">
          <button className="action-button action-button--secondary" disabled={pendingAction === 'backup-import'} type="submit">
            {pendingAction === 'backup-import' ? 'Importing...' : 'Import backup'}
          </button>
        </div>
      </form>
    </article>
  )
}
