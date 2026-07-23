import { vaultToMarkdown } from './exportVault';
import type { Vault } from './types';

/**
 * UI helper (not unit-tested — DOM/Blob side-effects). Triggers a browser
 * download of the vault rendered as markdown.
 */
export function downloadVaultMarkdown(vault: Vault): void {
  const blob = new Blob([vaultToMarkdown(vault.identity, vault.packs)], {
    type: 'text/markdown',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'meos.md';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
