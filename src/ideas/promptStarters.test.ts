import { describe, it, expect } from 'vitest';
import { generatePromptStarters } from './promptStarters';
import type { Identity, Pack } from '../vault/types';

const include = { name: true, doing: true, howToHelp: true };

const fullIdentity: Identity = {
  name: 'a nurse',
  doing: 'I run a small night-shift ward',
  styles: ['warm-encouraging'],
};

const fullPack: Pack = {
  id: 'p',
  label: 'Work',
  people: [
    { name: 'Tom', who: 'husband' },
    { name: 'Mia', who: 'daughter' },
  ],
  workingOn: 'getting my sleep schedule back on track',
  goals: 'finish my nursing certification',
  rightNow: 'covering extra shifts this month',
  include,
  updatedAt: 0,
  reviewedAt: 0,
};

const sparseIdentity: Identity = {
  name: 'Sam',
  doing: '',
  styles: [],
};

const sparsePack: Pack = {
  id: 'p',
  label: 'Personal',
  people: [],
  workingOn: '',
  include,
  updatedAt: 0,
  reviewedAt: 0,
};

describe('generatePromptStarters', () => {
  it('yields 3-5 starters for a full identity+pack, one containing the workingOn text', () => {
    const out = generatePromptStarters(fullIdentity, fullPack);
    expect(out.length).toBeGreaterThanOrEqual(3);
    expect(out.length).toBeLessThanOrEqual(5);
    expect(out.some((s) => s.includes('getting my sleep schedule back on track'))).toBe(true);
  });

  it('yields >= 2 starters for a sparse identity+pack with no empty quotes', () => {
    const out = generatePromptStarters(sparseIdentity, sparsePack);
    expect(out.length).toBeGreaterThanOrEqual(2);
    for (const s of out) {
      expect(s).not.toContain('""');
    }
  });

  it('is deterministic across calls', () => {
    expect(generatePromptStarters(fullIdentity, fullPack)).toEqual(
      generatePromptStarters(fullIdentity, fullPack),
    );
  });

  it('never returns more than 5 starters', () => {
    const out = generatePromptStarters(fullIdentity, fullPack);
    expect(out.length).toBeLessThanOrEqual(5);
  });

  it('never emits a starter with an empty quote even when fields are whitespace', () => {
    const pack: Pack = {
      ...sparsePack,
      workingOn: '   ',
      goals: '  ',
      rightNow: '   ',
      people: [{ name: '  ', who: '' }],
    };
    const out = generatePromptStarters(sparseIdentity, pack);
    for (const s of out) {
      expect(s).not.toContain('""');
    }
    expect(out.length).toBeGreaterThanOrEqual(2);
  });

  it('strips trailing sentence punctuation from quoted answers (no doubled periods)', () => {
    const pack: Pack = {
      ...fullPack,
      rightNow: 'I keep missing Etsy messages.',
      workingOn: 'Getting my shop off the ground!',
    };
    const out = generatePromptStarters(fullIdentity, pack);
    const joined = out.join('\n');
    expect(joined).toContain('"I keep missing Etsy messages"');
    expect(joined).toContain('"Getting my shop off the ground"');
    expect(joined).not.toContain('."');
    expect(joined).not.toContain('!"');
  });
});
