import type { VaultBackup } from './backupFormat';

export function downloadVaultBackup(backup: VaultBackup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const date = new Date(backup.exportedAt).toISOString().slice(0, 10);
  anchor.href = objectUrl;
  anchor.download = `retrovault-backup-${date}.json`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}
