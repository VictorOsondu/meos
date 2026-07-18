import { describe, expect, it } from 'vitest';
import { parseBackup, vaultToBackupJson } from './backup';
import type { Vault } from './types';

const maria: Vault = {
  name: 'Maria',
  doing: 'nurse, back at school for a CS degree',
  people: [
    { name: 'Tom', who: 'husband' },
    { name: 'Ada', who: 'daughter, 7' },
  ],
  workingOn: 'finishing my data structures course',
  styles: ['short-direct', 'explain-simply'],
  goals: 'switch into healthcare software',
  rightNow: 'exam week, low on sleep',
  boundaries: "don't sugarcoat feedback",
  values: 'honesty over comfort',
  updatedAt: 1234567890,
};

describe('vaultToBackupJson / parseBackup', () => {
  it('round-trips a populated vault', () => {
    const restored = parseBackup(vaultToBackupJson(maria));
    expect(restored).toEqual(maria);
  });

  it('produces a versioned, pretty-printed envelope', () => {
    const json = vaultToBackupJson(maria);
    const parsed = JSON.parse(json);
    expect(parsed.app).toBe('context-vault');
    expect(parsed.version).toBe(1);
    expect(parsed.vault.name).toBe('Maria');
    expect(json).toContain('\n'); // pretty-printed
  });

  it('rejects invalid JSON', () => {
    expect(() => parseBackup('not json {')).toThrow();
  });

  it('rejects a wrong app tag', () => {
    const json = JSON.stringify({ app: 'something-else', version: 1, vault: maria });
    expect(() => parseBackup(json)).toThrow();
  });

  it('rejects a missing vault object', () => {
    const json = JSON.stringify({ app: 'context-vault', version: 1 });
    expect(() => parseBackup(json)).toThrow();
  });

  it('rejects a missing required field (name)', () => {
    const { name: _drop, ...rest } = maria;
    const json = JSON.stringify({ app: 'context-vault', version: 1, vault: rest });
    expect(() => parseBackup(json)).toThrow();
  });

  it('rejects a wrong-typed required field (doing not a string)', () => {
    const json = JSON.stringify({
      app: 'context-vault',
      version: 1,
      vault: { ...maria, doing: 42 },
    });
    expect(() => parseBackup(json)).toThrow();
  });

  it('rejects a missing updatedAt', () => {
    const { updatedAt: _drop, ...rest } = maria;
    const json = JSON.stringify({ app: 'context-vault', version: 1, vault: rest });
    expect(() => parseBackup(json)).toThrow();
  });

  it('repairs: drops unknown style codes', () => {
    const json = JSON.stringify({
      app: 'context-vault',
      version: 1,
      vault: { ...maria, styles: ['short-direct', 'bogus-style', 'casual'] },
    });
    const restored = parseBackup(json);
    expect(restored.styles).toEqual(['short-direct', 'casual']);
  });

  it('repairs: drops malformed people entries', () => {
    const json = JSON.stringify({
      app: 'context-vault',
      version: 1,
      vault: {
        ...maria,
        people: [
          { name: 'Tom', who: 'husband' },
          { name: 42, who: 'bad' },
          'not-an-object',
          { who: 'no name' },
        ],
      },
    });
    const restored = parseBackup(json);
    expect(restored.people).toEqual([{ name: 'Tom', who: 'husband' }]);
  });

  it('trims strings and defaults missing optional fields to undefined', () => {
    const json = JSON.stringify({
      app: 'context-vault',
      version: 1,
      vault: {
        name: '  Sam  ',
        doing: 'writer',
        people: [],
        workingOn: 'a novel',
        styles: ['casual'],
        updatedAt: 5,
      },
    });
    const restored = parseBackup(json);
    expect(restored.name).toBe('Sam');
    expect(restored.goals).toBeUndefined();
    expect(restored.boundaries).toBeUndefined();
  });
});
