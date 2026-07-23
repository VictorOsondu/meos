import { describe, expect, it } from 'vitest';
import { parseBackup, vaultToBackupJson } from './backup';
import type { Vault } from './types';

const mariaVault: Vault = {
  identity: {
    name: 'Maria',
    doing: 'nurse, back at school for a CS degree',
    styles: ['short-direct', 'explain-simply'],
    boundaries: "don't sugarcoat feedback",
    values: 'honesty over comfort',
  },
  packs: [
    {
      id: 'p1',
      label: 'Everyday',
      people: [
        { name: 'Tom', who: 'husband' },
        { name: 'Ada', who: 'daughter, 7' },
      ],
      workingOn: 'finishing my data structures course',
      goals: 'switch into healthcare software',
      rightNow: 'exam week, low on sleep',
      include: { name: true, doing: true, howToHelp: true },
      updatedAt: 1234567890,
      reviewedAt: 1234567890,
    },
    {
      id: 'p2',
      label: 'Job hunt',
      people: [{ name: 'Recruiter', who: 'contact at Acme' }],
      workingOn: 'applications',
      goals: undefined,
      rightNow: undefined,
      include: { name: true, doing: false, howToHelp: true },
      updatedAt: 1234567891,
      reviewedAt: 1234567892,
    },
  ],
  activePackId: 'p1',
  updatedAt: 1234567895,
};

// Legacy v1 flat vault shape.
const legacyVault = {
  name: 'Sam',
  doing: 'writer',
  people: [
    { name: 'Jo', who: 'editor' },
    { name: 'Kim', who: 'agent' },
  ],
  workingOn: 'a novel',
  styles: ['casual', 'warm-encouraging'],
  goals: 'finish the draft',
  rightNow: 'mid-chapter',
  boundaries: 'no spoilers',
  values: 'craft',
  updatedAt: 999,
};

describe('vaultToBackupJson / parseBackup (v2)', () => {
  it('round-trips a populated new-shape vault', () => {
    const restored = parseBackup(vaultToBackupJson(mariaVault));
    expect(restored).toEqual(mariaVault);
  });

  it('produces a version:2 pretty-printed envelope', () => {
    const json = vaultToBackupJson(mariaVault);
    const parsed = JSON.parse(json);
    expect(parsed.app).toBe('meos');
    expect(parsed.version).toBe(2);
    expect(parsed.vault.identity.name).toBe('Maria');
    expect(json).toContain('\n');
  });

  it('migrates a version:1 legacy backup to the new shape', () => {
    const json = JSON.stringify({ app: 'meos', version: 1, vault: legacyVault });
    const restored = parseBackup(json, 'my-restored-id');

    expect(restored.identity).toEqual({
      name: 'Sam',
      doing: 'writer',
      styles: ['casual', 'warm-encouraging'],
      boundaries: 'no spoilers',
      values: 'craft',
    });
    expect(restored.packs).toHaveLength(1);
    const pack = restored.packs[0];
    expect(pack.id).toBe('my-restored-id');
    expect(pack.label).toBe('Everyday');
    expect(pack.people).toEqual([
      { name: 'Jo', who: 'editor' },
      { name: 'Kim', who: 'agent' },
    ]);
    expect(pack.workingOn).toBe('a novel');
    expect(pack.goals).toBe('finish the draft');
    expect(pack.rightNow).toBe('mid-chapter');
    expect(pack.include).toEqual({ name: true, doing: true, howToHelp: true });
    expect(pack.updatedAt).toBe(999);
    expect(pack.reviewedAt).toBe(999);
    expect(restored.activePackId).toBe('my-restored-id');
    expect(restored.updatedAt).toBe(999);
  });

  it('treats a vault with no packs array as legacy (missing version)', () => {
    // No `version` field at all, but flat legacy fields present.
    const json = JSON.stringify({ app: 'meos', vault: legacyVault });
    const restored = parseBackup(json, 'restored-pack');
    expect(restored.packs).toHaveLength(1);
    expect(restored.identity.name).toBe('Sam');
    expect(restored.activePackId).toBe('restored-pack');
  });

  it('uses the default newPackId when migrating without an explicit id', () => {
    const json = JSON.stringify({ app: 'meos', version: 1, vault: legacyVault });
    const restored = parseBackup(json);
    expect(restored.packs[0].id).toBe('restored-pack');
    expect(restored.activePackId).toBe('restored-pack');
  });

  it('rejects invalid JSON', () => {
    expect(() => parseBackup('not json {')).toThrow(/not valid JSON/);
  });

  it('rejects a wrong app tag', () => {
    const json = JSON.stringify({ app: 'something-else', version: 2, vault: mariaVault });
    expect(() => parseBackup(json)).toThrow(/wrong app tag/);
  });

  it('rejects a missing vault object', () => {
    const json = JSON.stringify({ app: 'meos', version: 2 });
    expect(() => parseBackup(json)).toThrow(/missing its vault data/);
  });

  it('rejects a missing required identity field (name)', () => {
    const bad = { ...mariaVault, identity: { ...mariaVault.identity, name: undefined } };
    const json = JSON.stringify({ app: 'meos', version: 2, vault: bad });
    expect(() => parseBackup(json)).toThrow();
  });

  it('rejects a missing vault-level updatedAt', () => {
    const bad = { ...mariaVault, updatedAt: undefined };
    const json = JSON.stringify({ app: 'meos', version: 2, vault: bad });
    expect(() => parseBackup(json)).toThrow(/missing a valid timestamp/);
  });

  it('rejects a vault-level updatedAt of Infinity (JSON 1e999)', () => {
    const json = `{
      "app": "meos",
      "version": 2,
      "vault": {
        "identity": { "name": "X", "doing": "y", "styles": [] },
        "packs": [
          {
            "id": "p1", "label": "L", "people": [], "workingOn": "w",
            "include": { "name": true, "doing": true, "howToHelp": true },
            "updatedAt": 1, "reviewedAt": 1
          }
        ],
        "activePackId": "p1",
        "updatedAt": 1e999
      }
    }`;
    expect(() => parseBackup(json)).toThrow(/missing a valid timestamp/);
  });

  it('falls back pack timestamps to vault stamp when non-finite or negative', () => {
    const json = `{
      "app": "meos",
      "version": 2,
      "vault": {
        "identity": { "name": "X", "doing": "y", "styles": [] },
        "packs": [
          {
            "id": "p1", "label": "L", "people": [], "workingOn": "w",
            "include": { "name": true, "doing": true, "howToHelp": true },
            "updatedAt": 1e999, "reviewedAt": -5
          }
        ],
        "activePackId": "p1",
        "updatedAt": 7000
      }
    }`;
    const restored = parseBackup(json);
    expect(restored.packs[0].updatedAt).toBe(7000);
    expect(restored.packs[0].reviewedAt).toBe(7000);
  });

  it('throws the friendly packs error for a v2 backup missing a packs array', () => {
    const json = JSON.stringify({
      app: 'meos',
      version: 2,
      vault: {
        identity: { name: 'X', doing: 'y', styles: [] },
        activePackId: 'p1',
        updatedAt: 1,
      },
    });
    expect(() => parseBackup(json)).toThrow(/invalid "packs" list/);
  });

  it('repairs: drops unknown style codes in identity', () => {
    const bad = {
      ...mariaVault,
      identity: { ...mariaVault.identity, styles: ['short-direct', 'bogus-style', 'casual'] },
    };
    const json = JSON.stringify({ app: 'meos', version: 2, vault: bad });
    const restored = parseBackup(json);
    expect(restored.identity.styles).toEqual(['short-direct', 'casual']);
  });

  it('repairs: drops malformed people entries within a pack', () => {
    const bad = {
      ...mariaVault,
      packs: [
        {
          ...mariaVault.packs[0],
          people: [
            { name: 'Tom', who: 'husband' },
            { name: 42, who: 'bad' },
            'not-an-object',
            { who: 'no name' },
          ],
        },
      ],
    };
    const json = JSON.stringify({ app: 'meos', version: 2, vault: bad });
    const restored = parseBackup(json);
    expect(restored.packs[0].people).toEqual([{ name: 'Tom', who: 'husband' }]);
  });

  it('defaults a missing/garbled include to all-true', () => {
    const bad = {
      ...mariaVault,
      packs: [{ ...mariaVault.packs[0], include: undefined }],
    };
    const json = JSON.stringify({ app: 'meos', version: 2, vault: bad });
    const restored = parseBackup(json);
    expect(restored.packs[0].include).toEqual({ name: true, doing: true, howToHelp: true });
  });

  it('only hides context when include key is explicitly false', () => {
    const bad = {
      ...mariaVault,
      packs: [{ ...mariaVault.packs[0], include: { name: false, doing: 'yes', howToHelp: 0 } }],
    };
    const json = JSON.stringify({ app: 'meos', version: 2, vault: bad });
    const restored = parseBackup(json);
    // name explicitly false -> false; doing not false -> true; howToHelp not false -> true
    expect(restored.packs[0].include).toEqual({ name: false, doing: true, howToHelp: true });
  });

  it('falls back pack timestamps to vault updatedAt when missing/NaN', () => {
    const bad = {
      ...mariaVault,
      updatedAt: 5000,
      packs: [{ ...mariaVault.packs[0], updatedAt: undefined, reviewedAt: 'nope' }],
    };
    const json = JSON.stringify({ app: 'meos', version: 2, vault: bad });
    const restored = parseBackup(json);
    expect(restored.packs[0].updatedAt).toBe(5000);
    expect(restored.packs[0].reviewedAt).toBe(5000);
  });

  it('throws when the packs array yields zero usable packs', () => {
    const bad = {
      ...mariaVault,
      packs: [{ label: 'no id' }, 'garbage', { id: 42 }],
    };
    const json = JSON.stringify({ app: 'meos', version: 2, vault: bad });
    expect(() => parseBackup(json)).toThrow(/no usable packs/);
  });

  it('falls back activePackId to the first pack id when it matches nothing', () => {
    const bad = { ...mariaVault, activePackId: 'does-not-exist' };
    const json = JSON.stringify({ app: 'meos', version: 2, vault: bad });
    const restored = parseBackup(json);
    expect(restored.activePackId).toBe('p1');
  });

  it('does not pollute Object.prototype via a v2 vault __proto__ key', () => {
    const json = `{
      "app": "meos",
      "version": 2,
      "vault": {
        "identity": { "name": "X", "doing": "y", "styles": [] },
        "packs": [
          {
            "id": "p1", "label": "L", "people": [], "workingOn": "w",
            "include": { "name": true, "doing": true, "howToHelp": true },
            "updatedAt": 1, "reviewedAt": 1,
            "__proto__": { "polluted": true }
          }
        ],
        "activePackId": "p1",
        "updatedAt": 1,
        "__proto__": { "polluted": true }
      }
    }`;
    const restored = parseBackup(json);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect((restored as unknown as Record<string, unknown>).polluted).toBeUndefined();
    expect((restored.packs[0] as unknown as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(restored, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(restored.packs[0], '__proto__')).toBe(false);
  });

  it('trims strings and defaults missing optional fields to undefined', () => {
    const json = JSON.stringify({
      app: 'meos',
      version: 2,
      vault: {
        identity: { name: '  Sam  ', doing: 'writer', styles: ['casual'] },
        packs: [
          {
            id: '  pk  ',
            label: '  Main  ',
            people: [],
            workingOn: '  a novel  ',
            include: { name: true, doing: true, howToHelp: true },
            updatedAt: 5,
            reviewedAt: 5,
          },
        ],
        activePackId: '  pk  ',
        updatedAt: 5,
      },
    });
    const restored = parseBackup(json);
    expect(restored.identity.name).toBe('Sam');
    expect(restored.identity.boundaries).toBeUndefined();
    expect(restored.identity.values).toBeUndefined();
    expect(restored.packs[0].id).toBe('pk');
    expect(restored.packs[0].label).toBe('Main');
    expect(restored.packs[0].workingOn).toBe('a novel');
    expect(restored.packs[0].goals).toBeUndefined();
    // activePackId should match the trimmed pack id.
    expect(restored.activePackId).toBe('pk');
  });
});
