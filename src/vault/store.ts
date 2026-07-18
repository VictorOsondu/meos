import { get, set, del } from 'idb-keyval';
import type { OnboardingDraft, Vault } from './types';

const KEY = 'vault';
const DRAFT_KEY = 'onboarding-draft';

export async function saveVault(vault: Vault): Promise<void> {
  await set(KEY, vault);
}

export async function loadVault(): Promise<Vault | null> {
  return (await get(KEY)) ?? null;
}

export async function clearVault(): Promise<void> {
  await del(KEY);
}

// In-progress onboarding answers, kept under a separate key from the real vault
// so an interrupted user can resume where they left off.
export async function saveDraft(draft: OnboardingDraft): Promise<void> {
  await set(DRAFT_KEY, draft);
}

export async function loadDraft(): Promise<OnboardingDraft | null> {
  return (await get(DRAFT_KEY)) ?? null;
}

export async function clearDraft(): Promise<void> {
  await del(DRAFT_KEY);
}
