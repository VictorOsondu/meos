import { describe, it, expect } from 'vitest';
import { generatePromptStarters } from './promptStarters';
import type { Vault } from '../vault/types';

const fullVault: Vault = {
  name: 'a nurse',
  doing: 'I run a small night-shift ward',
  people: [
    { name: 'Tom', who: 'husband' },
    { name: 'Mia', who: 'daughter' },
  ],
  workingOn: 'getting my sleep schedule back on track',
  styles: ['warm-encouraging'],
  goals: 'finish my nursing certification',
  rightNow: 'covering extra shifts this month',
  updatedAt: 0,
};

const sparseVault: Vault = {
  name: 'Sam',
  doing: '',
  people: [],
  workingOn: '',
  styles: [],
  updatedAt: 0,
};

describe('generatePromptStarters', () => {
  it('yields 3-5 starters for a full vault, one containing the workingOn text', () => {
    const out = generatePromptStarters(fullVault);
    expect(out.length).toBeGreaterThanOrEqual(3);
    expect(out.length).toBeLessThanOrEqual(5);
    expect(out.some((s) => s.includes('getting my sleep schedule back on track'))).toBe(true);
  });

  it('yields >= 2 starters for a sparse vault with no empty quotes', () => {
    const out = generatePromptStarters(sparseVault);
    expect(out.length).toBeGreaterThanOrEqual(2);
    for (const s of out) {
      expect(s).not.toContain('""');
    }
  });

  it('is deterministic across calls', () => {
    expect(generatePromptStarters(fullVault)).toEqual(generatePromptStarters(fullVault));
  });

  it('never returns more than 5 starters', () => {
    const out = generatePromptStarters(fullVault);
    expect(out.length).toBeLessThanOrEqual(5);
  });

  it('never emits a starter with an empty quote even when fields are whitespace', () => {
    const v: Vault = {
      ...sparseVault,
      workingOn: '   ',
      goals: '  ',
      rightNow: '   ',
      people: [{ name: '  ', who: '' }],
    };
    const out = generatePromptStarters(v);
    for (const s of out) {
      expect(s).not.toContain('""');
    }
    expect(out.length).toBeGreaterThanOrEqual(2);
  });

  it('strips trailing sentence punctuation from quoted answers (no doubled periods)', () => {
    const v: Vault = {
      ...fullVault,
      rightNow: 'I keep missing Etsy messages.',
      workingOn: 'Getting my shop off the ground!',
    };
    const out = generatePromptStarters(v);
    const joined = out.join('\n');
    expect(joined).toContain('"I keep missing Etsy messages"');
    expect(joined).toContain('"Getting my shop off the ground"');
    expect(joined).not.toContain('."');
    expect(joined).not.toContain('!"');
  });
});
