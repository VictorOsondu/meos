import { describe, it, expect } from 'vitest';
import { get, set } from 'idb-keyval';

// Smoke test: proves fake-indexeddb (loaded in setup.ts) works with idb-keyval.
describe('idb-keyval + fake-indexeddb', () => {
  it('round-trips a value through IndexedDB', async () => {
    await set('smoke', { ok: true });
    expect(await get('smoke')).toEqual({ ok: true });
  });
});
