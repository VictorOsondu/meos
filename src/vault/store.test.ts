import { describe, it, expect, beforeEach } from 'vitest';
import { saveVault, loadVault, clearVault } from './store';
import type { Vault } from './types';

const maria: Vault = {
  name: 'Maria', doing: 'bookkeeper', people: [{ name: 'Tom', who: 'husband' }],
  workingOn: 'grow clients', styles: ['short-direct'], updatedAt: 123,
};

describe('vault store', () => {
  beforeEach(async () => { await clearVault(); });
  it('round-trips a vault', async () => {
    await saveVault(maria);
    expect(await loadVault()).toEqual(maria);
  });
  it('returns null when nothing saved', async () => {
    expect(await loadVault()).toBeNull();
  });
  it('clearVault removes the saved vault', async () => {
    await saveVault(maria);
    await clearVault();
    expect(await loadVault()).toBeNull();
  });
  it('overwrites on second save', async () => {
    await saveVault(maria);
    await saveVault({ ...maria, name: 'Ada' });
    expect((await loadVault())?.name).toBe('Ada');
  });
});
