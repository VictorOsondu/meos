import { get, set, del } from 'idb-keyval';
import type { Vault } from './types';

const KEY = 'vault';

export async function saveVault(vault: Vault): Promise<void> {
  await set(KEY, vault);
}

export async function loadVault(): Promise<Vault | null> {
  return (await get(KEY)) ?? null;
}

export async function clearVault(): Promise<void> {
  await del(KEY);
}
