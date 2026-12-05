import { useRef, useState, type ChangeEvent } from 'react';
import { MAX_BACKUP_BYTES, parseVaultBackup, summarizeVaultBackup, type BackupPreview, type VaultBackup } from './backupFormat';
import type { RestoreSummary } from './backupService';

type BackupPageProps = {
  accountEmail?: string;
  exporting: boolean;
  importing: boolean;
  onExport(): Promise<void>;
  onRestore(backup: VaultBackup, onProgress: (completed: number, total: number) => void): Promise<RestoreSummary | null>;
};

export function BackupPage({ accountEmail, exporting, importing, onExport, onRestore }: BackupPageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<VaultBackup | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<RestoreSummary | null>(null);
  const [restoreProgress, setRestoreProgress] = useState({ completed: 0, total: 0 });

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    setBackup(null);
    setPreview(null);
    setSummary(null);
    setFileName('');
    setError('');
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      setError('Backup files must be 5 MB or smaller.');
      input.value = '';
      return;
    }
    try {
      const parsed = parseVaultBackup(JSON.parse(await file.text()) as unknown);
      setBackup(parsed);
      setPreview(summarizeVaultBackup(parsed));
      setFileName(file.name);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'This backup file could not be read.');
      input.value = '';
    }
  }

  async function restore() {
    if (!backup) return;
    setError('');
    setSummary(null);
    try {
      setRestoreProgress({ completed: 0, total: backup.resources.length });
      const result = await onRestore(backup, (completed, total) => setRestoreProgress({ completed, total }));
      if (!result) {
        setBackup(null);
        setPreview(null);
        setFileName('');
        if (inputRef.current) inputRef.current.value = '';
        return;
      }
      setSummary(result);
      setBackup(null);
      setPreview(null);
      setFileName('');
      if (inputRef.current) inputRef.current.value = '';
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The backup could not be restored.');
    }
  }

  return (
    <section className="backup-page" aria-label="Backup and restore your library">
      <div className="backup-card">
        <div className="backup-card-heading">
          <span className="backup-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M5 15v5h14v-5" /></svg></span>
          <div><h2>Download a backup</h2><p>Save a private copy of your collections, tags, links, and their saved states.</p></div>
        </div>
        <button className="primary-button" disabled={exporting} onClick={() => void onExport()} type="button">{exporting ? 'Preparing backup…' : 'Download JSON backup'}</button>
      </div>

      <div className="backup-card">
        <div className="backup-card-heading">
          <span className="backup-card-icon backup-restore-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21V9m5 5-5-5-5 5" /><path d="M19 9V4H5v5" /></svg></span>
          <div><h2>Restore from a backup</h2><p>Review the file before adding anything to this account.</p></div>
        </div>
        <label className="backup-file-label" htmlFor="backup-file">Choose a RetroVault JSON backup</label>
        <input ref={inputRef} id="backup-file" className="backup-file-input" type="file" accept=".json,application/json" onChange={(event) => void selectFile(event)} disabled={importing} />
        {fileName ? <p className="backup-file-name">Selected: <strong>{fileName}</strong></p> : null}
        {preview ? <div className="backup-preview" aria-live="polite">
          <h3>Backup preview</h3>
          <dl><div><dt>Resources</dt><dd>{preview.resourceCount}</dd></div><div><dt>Collections</dt><dd>{preview.collectionCount}</dd></div><div><dt>Tags</dt><dd>{preview.tagCount}</dd></div><div><dt>Relationships</dt><dd>{preview.relationshipCount}</dd></div></dl>
          <p>Target account: <strong>{accountEmail || 'Signed-in account'}</strong></p>
          <p>Existing links keep their current details. Missing links and relationships are added; nothing is deleted.</p>
          {importing ? <div className="backup-progress" role="status" aria-live="polite"><progress max={restoreProgress.total || 1} value={restoreProgress.completed} /><span>Processing {restoreProgress.completed} of {restoreProgress.total} resources…</span></div> : null}
          <button className="primary-button" disabled={importing} onClick={() => void restore()} type="button">{importing ? 'Restoring backup…' : 'Restore this backup'}</button>
        </div> : null}
      </div>

      {error ? <p className="backup-message backup-error" role="alert">{error}</p> : null}
      {summary ? <div className="backup-message backup-result" role="status" aria-live="polite">
        <h2>Restore finished</h2>
        <p>{summary.createdResources} resources added · {summary.existingResources} already existed · {summary.createdCollections} collections added · {summary.createdTags} tags added · {summary.createdRelationships} relationships added.</p>
        {summary.failures.length ? <details><summary>{summary.failures.length} item(s) need attention</summary><ul>{summary.failures.map((failure, index) => <li key={`${index}-${failure}`}>{failure}</li>)}</ul></details> : null}
      </div> : null}
    </section>
  );
}
