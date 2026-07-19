import { describe, it, expect } from 'vitest';
import { generateContextBlock } from './generateContextBlock';
import type { Vault } from './types';

const maria: Vault = {
  name: 'Maria',
  doing: 'I run a small bookkeeping business (3 clients, growing) and organize my household.',
  people: [{ name: 'Tom', who: 'husband, shift worker' }, { name: 'Leo', who: 'son, 9' }],
  workingOn: 'Grow to 6 steady clients this year',
  styles: ['short-direct', 'no-fluff'],
  updatedAt: 0,
};

describe('generateContextBlock', () => {
  it('includes a leading instruction line', () => {
    expect(generateContextBlock(maria, { voice: 'first-person', length: 'standard' }))
      .toMatch(/^Use this context in every response/);
  });
  it('first-person renders name in "I\'m X" form', () => {
    expect(generateContextBlock(maria, { voice: 'first-person', length: 'standard' }))
      .toContain("I'm Maria");
  });
  it('third-person renders name in "The user is X" form', () => {
    const out = generateContextBlock(maria, { voice: 'third-person', length: 'standard' });
    expect(out).toContain('The user is Maria');
    expect(out).not.toContain("I'm Maria");
  });
  it('lists people by name and role', () => {
    expect(generateContextBlock(maria, { voice: 'first-person', length: 'standard' }))
      .toMatch(/Tom \(husband, shift worker\)/);
  });
  it('maps style codes to human phrases', () => {
    const out = generateContextBlock(maria, { voice: 'first-person', length: 'standard' });
    expect(out).toMatch(/brief|direct/i);
    expect(out).not.toContain('short-direct');
  });
  it('compact is shorter than detailed', () => {
    const c = generateContextBlock(maria, { voice: 'first-person', length: 'compact' });
    const d = generateContextBlock(maria, { voice: 'first-person', length: 'detailed' });
    expect(c.length).toBeLessThan(d.length);
  });
  it('omits empty optional sections cleanly (no empty headers)', () => {
    expect(generateContextBlock(maria, { voice: 'first-person', length: 'standard' }))
      .not.toMatch(/RIGHT NOW\n\n/);
  });

  it('compact renders only ABOUT ME and HOW TO HELP (no people/working sections)', () => {
    const out = generateContextBlock(maria, { voice: 'first-person', length: 'compact' });
    expect(out).toContain('ABOUT ME');
    expect(out).toMatch(/HOW TO HELP/);
    expect(out).not.toContain('MY PEOPLE');
    expect(out).not.toMatch(/WORKING TOWARD/);
  });

  it('detailed appends the closing assumption line', () => {
    const out = generateContextBlock(maria, { voice: 'first-person', length: 'detailed' });
    expect(out).toMatch(/assume this context without me repeating it\.$/);
  });

  it('third-person shifts pronouns in ABOUT ME and headers', () => {
    const out = generateContextBlock(maria, { voice: 'third-person', length: 'standard' });
    expect(out).toContain('The user is Maria');
    expect(out).toMatch(/They run a small bookkeeping business/);
    expect(out).toContain('HOW TO HELP THEM');
    expect(out).toContain('WHAT THEY ARE WORKING TOWARD');
    expect(out).not.toContain("HOW TO HELP ME");
  });

  it('renders RIGHT NOW when set, and folds goals/boundaries/values', () => {
    const full: Vault = {
      ...maria,
      rightNow: 'Buried in Q2 tax filings',
      goals: 'Take one full weekend off per month',
      boundaries: "Don't suggest hiring — not ready",
      values: 'Honesty over hype',
    };
    const out = generateContextBlock(full, { voice: 'first-person', length: 'standard' });
    expect(out).toContain('RIGHT NOW');
    expect(out).toContain('Buried in Q2 tax filings');
    expect(out).toContain('Take one full weekend off per month');
    expect(out).toContain("- Don't suggest hiring — not ready");
    expect(out).toContain('- Honesty over hype');
  });

  it('omits MY PEOPLE section entirely when there are no people', () => {
    const solo: Vault = { ...maria, people: [] };
    const out = generateContextBlock(solo, { voice: 'first-person', length: 'standard' });
    expect(out).not.toContain('MY PEOPLE');
  });

  it('third-person lead line and ABOUT THE USER header switch voice', () => {
    const out = generateContextBlock(maria, { voice: 'third-person', length: 'standard' });
    expect(out).toMatch(/^Use this context in every response unless the user says otherwise\./);
    expect(out).toContain('ABOUT THE USER');
    expect(out).not.toContain('ABOUT ME');
  });

  it('third-person leaks no first-person pronouns anywhere', () => {
    const v: Vault = {
      ...maria,
      styles: ['explain-simply'],
      workingOn: "I'm growing my client base and I care about my craft",
      boundaries: "Don't push me — I set my own pace",
      goals: 'I want more time for myself',
      rightNow: "I'm buried in filings",
      values: 'I value honesty',
    };
    const out = generateContextBlock(v, { voice: 'third-person', length: 'detailed' });
    expect(out).not.toMatch(/\bI\b/);
    expect(out).not.toMatch(/\bmy\b/);
    expect(out).not.toMatch(/\bI'm\b/);
  });

  it('third-person recapitalizes sentences after pronoun shift', () => {
    const v: Vault = { ...maria, doing: 'I mentor teens. I care about fairness.' };
    const out = generateContextBlock(v, { voice: 'third-person', length: 'compact' });
    expect(out).toContain('They mentor teens. They care about fairness.');
  });

  it('skips a whitespace-only optional field', () => {
    const v: Vault = { ...maria, rightNow: '   ' };
    const out = generateContextBlock(v, { voice: 'first-person', length: 'standard' });
    expect(out).not.toContain('RIGHT NOW');
  });

  it('renders a person with a name but blank who as just the name', () => {
    const v: Vault = { ...maria, people: [{ name: 'Ada', who: '' }] };
    const out = generateContextBlock(v, { voice: 'first-person', length: 'standard' });
    expect(out).toContain('Ada');
    expect(out).not.toContain('Ada (');
  });

  it('third-person shifts "I am" and "I was" with correct verb agreement', () => {
    const v: Vault = { ...maria, doing: 'I am a nurse and I was in the army.' };
    const out = generateContextBlock(v, { voice: 'third-person', length: 'compact' });
    expect(out).toContain('They are a nurse and they were in the army.');
  });

  it('third-person uses THEIR PEOPLE header (MY PEOPLE stays first-person)', () => {
    const third = generateContextBlock(maria, { voice: 'third-person', length: 'standard' });
    const first = generateContextBlock(maria, { voice: 'first-person', length: 'standard' });
    expect(third).toContain('THEIR PEOPLE');
    expect(third).not.toContain('MY PEOPLE');
    expect(first).toContain('MY PEOPLE');
  });

  it('third-person shifts pronouns inside a person\'s "who" description', () => {
    const v: Vault = { ...maria, people: [{ name: 'Tom', who: 'my husband' }] };
    const out = generateContextBlock(v, { voice: 'third-person', length: 'standard' });
    expect(out).toContain('Tom (their husband)');
  });

  it('third-person shifts sentence-initial Me and Mine', () => {
    const v: Vault = { ...maria, doing: 'Me and my sister run the shop. Mine is the night shift.' };
    const out = generateContextBlock(v, { voice: 'third-person', length: 'compact' });
    expect(out).toContain('They and their sister run the shop. Theirs is the night shift.');
  });

  it('does not double the period after a name ending in punctuation', () => {
    const v: Vault = { ...maria, name: 'Dr. Ana Ruiz.' };
    const out = generateContextBlock(v, { voice: 'first-person', length: 'compact' });
    expect(out).toContain("I'm Dr. Ana Ruiz.");
    expect(out).not.toContain('Ruiz..');
  });

  it('third-person recapitalization leaves abbreviations like e.g. alone', () => {
    const v: Vault = { ...maria, doing: 'I build tools, e.g. small scripts.' };
    const out = generateContextBlock(v, { voice: 'third-person', length: 'compact' });
    expect(out).toContain('They build tools, e.g. small scripts.');
  });
});
