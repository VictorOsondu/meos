import { describe, it, expect, beforeEach } from 'vitest';
import { set } from 'idb-keyval';
import {
  saveVault, loadVault, clearVault,
  saveDraft, loadDraft, clearDraft,
} from './store';
import type { OnboardingDraft, Vault } from './types';
import { buildInitialVault } from './packs';

const NOW = 1_000;
const OTHER_NOW = 2_000;

// A legacy flat vault as stored by the OLD data model (pre-packs).
const legacyFlat = {
  name: 'Maria', doing: 'bookkeeper', people: [{ name: 'Tom', who: 'husband' }],
  workingOn: 'grow clients', styles: ['short-direct'], updatedAt: 123,
};

const mariaDraft: OnboardingDraft = {
  name: 'Maria', doing: 'bookkeeper', people: [{ name: 'Tom', who: 'husband' }],
  workingOn: 'grow clients', styles: ['short-direct'],
};

const newVault: Vault = buildInitialVault(mariaDraft, NOW, 'pack-seed');

describe('vault store', () => {
  beforeEach(async () => { await clearVault(); });

  it('migrates a legacy flat vault on load', async () => {
    await set('vault', legacyFlat);
    const v = await loadVault(NOW, 'pack-x');
    expect(v).not.toBeNull();
    expect(v!.identity).toBeDefined();
    expect(v!.identity.name).toBe('Maria');
    expect(v!.packs).toHaveLength(1);
    expect(v!.packs[0].label).toBe('Everyday');
    expect(v!.activePackId).toBe('pack-x');
  });

  it('persists the migration once (write-back)', async () => {
    await set('vault', legacyFlat);
    const first = await loadVault(NOW, 'pack-x');
    expect(first!.activePackId).toBe('pack-x');
    // Second load with a DIFFERENT id must return the ALREADY-migrated vault,
    // proving the upgrade was written back and passed through by reference.
    const second = await loadVault(OTHER_NOW, 'pack-y');
    expect(second!.activePackId).toBe('pack-x');
  });

  it('returns a new-shape vault unchanged', async () => {
    await set('vault', newVault);
    const v = await loadVault(OTHER_NOW, 'pack-y');
    expect(v!.packs).toHaveLength(1);
    expect(v!.packs[0].label).toBe('Everyday');
    expect(v!.activePackId).toBe('pack-seed');
  });

  it('round-trips a vault via saveVault', async () => {
    await saveVault(newVault);
    expect(await loadVault(NOW, 'pack-x')).toEqual(newVault);
  });

  it('returns null when nothing saved', async () => {
    expect(await loadVault(NOW, 'pack-x')).toBeNull();
  });

  it('clearVault removes the saved vault', async () => {
    await saveVault(newVault);
    await clearVault();
    expect(await loadVault(NOW, 'pack-x')).toBeNull();
  });

  it('overwrites on second save', async () => {
    await saveVault(newVault);
    await saveVault({ ...newVault, activePackId: 'pack-z' });
    expect((await loadVault(NOW, 'pack-x'))?.activePackId).toBe('pack-z');
  });
});

describe('onboarding draft store', () => {
  beforeEach(async () => { await clearDraft(); });
  it('round-trips a draft', async () => {
    await saveDraft(mariaDraft);
    expect(await loadDraft()).toEqual(mariaDraft);
  });
  it('returns null when nothing saved', async () => {
    expect(await loadDraft()).toBeNull();
  });
  it('clearDraft removes the saved draft', async () => {
    await saveDraft(mariaDraft);
    await clearDraft();
    expect(await loadDraft()).toBeNull();
  });
  it('draft is stored separately from the vault', async () => {
    await saveVault(newVault);
    await clearDraft();
    expect(await loadDraft()).toBeNull();
    expect(await loadVault(NOW, 'pack-x')).toEqual(newVault);
  });
});
