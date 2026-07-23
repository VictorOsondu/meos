import { describe, it, expect } from 'vitest';
import { createPack, clonePack, markReviewed, buildInitialVault, migrateVault, applyDraftToVault, DEFAULT_INCLUDE } from './packs';
import type { OnboardingDraft, Pack, Vault } from './types';

const NOW = 1_700_000_000_000;

describe('createPack', () => {
  it('creates an empty pack with all identity included and now-stamped', () => {
    const p = createPack('Work', NOW, 'id-1');
    expect(p).toEqual({
      id: 'id-1', label: 'Work', people: [], workingOn: '',
      goals: undefined, rightNow: undefined,
      include: { name: true, doing: true, howToHelp: true },
      updatedAt: NOW, reviewedAt: NOW,
    });
  });
});

describe('clonePack', () => {
  it('copies situational fields + include, new id/label, fresh timestamps', () => {
    const src: Pack = {
      id: 'a', label: 'Work', people: [{ name: 'Sam', who: 'boss' }],
      workingOn: 'launch', goals: 'grow', rightNow: 'busy',
      include: { name: false, doing: true, howToHelp: true },
      updatedAt: 1, reviewedAt: 1,
    };
    const c = clonePack(src, 'Work copy', NOW, 'b');
    expect(c.id).toBe('b');
    expect(c.label).toBe('Work copy');
    expect(c.people).toEqual([{ name: 'Sam', who: 'boss' }]);
    expect(c.people).not.toBe(src.people); // deep copy
    expect(c.include).toEqual(src.include);
    expect(c.include).not.toBe(src.include);
    expect(c.updatedAt).toBe(NOW);
    expect(c.reviewedAt).toBe(NOW);
  });
});

describe('markReviewed', () => {
  it('bumps reviewedAt only, leaves updatedAt', () => {
    const p = createPack('Work', 1, 'id-1');
    const r = markReviewed(p, NOW);
    expect(r.reviewedAt).toBe(NOW);
    expect(r.updatedAt).toBe(1);
  });
});

describe('buildInitialVault', () => {
  it('splits an onboarding draft into identity + one Everyday pack', () => {
    const draft: OnboardingDraft = {
      name: 'Ada', doing: 'I build things', people: [{ name: 'Tom', who: 'husband' }],
      workingOn: 'a book', styles: ['no-fluff'], goals: 'finish', rightNow: 'tired',
      boundaries: "don't preach", values: 'honesty',
    };
    const v = buildInitialVault(draft, NOW, 'pack-1');
    expect(v.identity).toEqual({
      name: 'Ada', doing: 'I build things', styles: ['no-fluff'],
      boundaries: "don't preach", values: 'honesty',
    });
    expect(v.packs).toHaveLength(1);
    expect(v.packs[0]).toMatchObject({
      id: 'pack-1', label: 'Everyday',
      people: [{ name: 'Tom', who: 'husband' }],
      workingOn: 'a book', goals: 'finish', rightNow: 'tired',
      include: DEFAULT_INCLUDE, updatedAt: NOW, reviewedAt: NOW,
    });
    expect(v.activePackId).toBe('pack-1');
    expect(v.updatedAt).toBe(NOW);
  });
});

describe('migrateVault', () => {
  const legacy = {
    name: 'Ada', doing: 'I build', people: [{ name: 'Tom', who: 'husband' }],
    workingOn: 'a book', styles: ['no-fluff'], goals: 'finish',
    rightNow: 'tired', boundaries: 'no preaching', values: 'honesty',
    updatedAt: 42,
  };

  it('detects a legacy vault and splits it, preserving updatedAt as reviewedAt', () => {
    const v = migrateVault(legacy, NOW, 'pack-1');
    expect(v.identity.name).toBe('Ada');
    expect(v.packs[0]).toMatchObject({
      label: 'Everyday', workingOn: 'a book',
      updatedAt: 42, reviewedAt: 42,
    });
    expect(v.activePackId).toBe('pack-1');
  });

  it('returns an already-migrated vault unchanged', () => {
    const already = buildInitialVault(
      { name: 'x', doing: 'y', people: [], workingOn: '', styles: [] } as any, NOW, 'p');
    expect(migrateVault(already, NOW, 'ignored')).toBe(already);
  });

  it('recovers a corrupted vault with an EMPTY packs array (falls through to rebuild)', () => {
    const v = migrateVault(
      { identity: {}, packs: [], activePackId: 'x', updatedAt: 5 }, NOW, 'p');
    expect(v.packs).toHaveLength(1);
    expect(v.packs[0].label).toBe('Everyday');
    expect(v.activePackId).toBe('p');
  });
});

describe('applyDraftToVault', () => {
  function twoPackVault(): Vault {
    const packA: Pack = {
      id: 'a', label: 'Everyday', people: [{ name: 'Tom', who: 'husband' }],
      workingOn: 'a book', goals: 'finish', rightNow: 'tired',
      include: { name: true, doing: true, howToHelp: true },
      updatedAt: 1, reviewedAt: 1,
    };
    const packB: Pack = {
      id: 'b', label: 'Work', people: [{ name: 'Sam', who: 'boss' }],
      workingOn: 'launch', goals: 'grow', rightNow: 'busy',
      include: { name: false, doing: true, howToHelp: false },
      updatedAt: 2, reviewedAt: 2,
    };
    return {
      identity: { name: 'Ada', doing: 'I build', styles: ['no-fluff'] },
      packs: [packA, packB], activePackId: 'a', updatedAt: 1,
    };
  }

  const draft: OnboardingDraft = {
    name: 'Ada 2', doing: 'I build better', people: [{ name: 'Tom', who: 'partner' }],
    workingOn: 'a novel', styles: ['warm-encouraging'], goals: 'ship',
    rightNow: 'focused', boundaries: 'no jargon', values: 'candor',
  };

  it('merges the draft into identity + the active pack, stamping updatedAt/reviewedAt', () => {
    const v = applyDraftToVault(twoPackVault(), draft, NOW);
    expect(v.identity).toEqual({
      name: 'Ada 2', doing: 'I build better', styles: ['warm-encouraging'],
      boundaries: 'no jargon', values: 'candor',
    });
    const a = v.packs.find((p) => p.id === 'a')!;
    expect(a).toMatchObject({
      people: [{ name: 'Tom', who: 'partner' }], workingOn: 'a novel',
      goals: 'ship', rightNow: 'focused', updatedAt: NOW, reviewedAt: NOW,
    });
    expect(v.updatedAt).toBe(NOW);
    expect(v.activePackId).toBe('a');
  });

  it('preserves the active pack id, label, and include flags', () => {
    const v = applyDraftToVault(twoPackVault(), draft, NOW);
    const a = v.packs.find((p) => p.id === 'a')!;
    expect(a.id).toBe('a');
    expect(a.label).toBe('Everyday');
    expect(a.include).toEqual({ name: true, doing: true, howToHelp: true });
  });

  it('leaves non-active packs byte-identical (including include flags)', () => {
    const original = twoPackVault();
    const before = original.packs.find((p) => p.id === 'b')!;
    const v = applyDraftToVault(original, draft, NOW);
    const after = v.packs.find((p) => p.id === 'b')!;
    expect(after).toEqual(before);
    expect(after.include).toEqual({ name: false, doing: true, howToHelp: false });
  });
});
