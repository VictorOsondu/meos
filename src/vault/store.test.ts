import { describe, it, expect, beforeEach } from 'vitest';
import {
  saveVault, loadVault, clearVault,
  saveDraft, loadDraft, clearDraft,
} from './store';
import type { OnboardingDraft, Vault } from './types';

const maria: Vault = {
  name: 'Maria', doing: 'bookkeeper', people: [{ name: 'Tom', who: 'husband' }],
  workingOn: 'grow clients', styles: ['short-direct'], updatedAt: 123,
};

const mariaDraft: OnboardingDraft = {
  name: 'Maria', doing: 'bookkeeper', people: [{ name: 'Tom', who: 'husband' }],
  workingOn: 'grow clients', styles: ['short-direct'],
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
    await saveVault(maria);
    await clearDraft();
    expect(await loadDraft()).toBeNull();
    expect(await loadVault()).toEqual(maria);
  });
});
