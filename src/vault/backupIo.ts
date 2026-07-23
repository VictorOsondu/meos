import { parseBackup, vaultToBackupJson } from './backup';
import type { Vault } from './types';

/**
 * UI helper (not unit-tested — DOM/Blob side-effects). Triggers a browser
 * download of the vault as a machine-restorable JSON backup.
 */
export function downloadBackup(vault: Vault): void {
  const blob = new Blob([vaultToBackupJson(vault)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'meos-backup.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * UI helper (not unit-tested — File IO). Read a chosen backup file and parse it
 * into a clean Vault. Errors from parseBackup propagate to the caller.
 */
export async function readBackupFile(file: File): Promise<Vault> {
  const text = await file.text();
  // Impure caller: mint a unique pack id so a restored legacy pack can't
  // collide with an existing 'restored-pack'.
  return parseBackup(text, crypto.randomUUID());
}
