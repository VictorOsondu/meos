import { describe, it, expect } from 'vitest';
import { generateContextBlock } from './generateContextBlock';
import type { Identity, Pack } from './types';

const idn = (o: Partial<Identity> = {}): Identity => ({
  name: 'Maria',
  doing: 'I run a small bookkeeping business (3 clients, growing) and organize my household.',
  styles: ['short-direct', 'no-fluff'],
  ...o,
});

const pk = (o: Partial<Pack> = {}): Pack => ({
  id: 'p',
  label: 'Everyday',
  people: [{ name: 'Tom', who: 'husband, shift worker' }, { name: 'Leo', who: 'son, 9' }],
  workingOn: 'Grow to 6 steady clients this year',
  goals: undefined,
  rightNow: undefined,
  include: { name: true, doing: true, howToHelp: true },
  updatedAt: 0,
  reviewedAt: 0,
  ...o,
});

describe('generateContextBlock', () => {
  it('includes a leading instruction line', () => {
    expect(generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'standard' }))
      .toMatch(/^Use this context when it's materially relevant/);
  });
  it('first-person renders name in "I\'m X" form', () => {
    expect(generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'standard' }))
      .toContain("I'm Maria");
  });
  it('third-person renders name in "The user is X" form', () => {
    const out = generateContextBlock(idn(), pk(), { voice: 'third-person', length: 'standard' });
    expect(out).toContain('The user is Maria');
    expect(out).not.toContain("I'm Maria");
  });
  it('lists people by name and role', () => {
    expect(generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'standard' }))
      .toMatch(/Tom \(husband, shift worker\)/);
  });
  it('maps style codes to human phrases', () => {
    const out = generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'standard' });
    expect(out).toMatch(/brief|direct/i);
    expect(out).not.toContain('short-direct');
  });
  it('compact is shorter than detailed', () => {
    const c = generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'compact' });
    const d = generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'detailed' });
    expect(c.length).toBeLessThan(d.length);
  });
  it('omits empty optional sections cleanly (no empty headers)', () => {
    expect(generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'standard' }))
      .not.toMatch(/RIGHT NOW\n\n/);
  });

  it('compact renders only ABOUT ME and HOW TO HELP (no people/working sections)', () => {
    const out = generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'compact' });
    expect(out).toContain('ABOUT ME');
    expect(out).toMatch(/HOW TO HELP/);
    expect(out).not.toContain('MY PEOPLE');
    expect(out).not.toMatch(/WORKING TOWARD/);
  });

  it('detailed appends the closing assumption line', () => {
    const out = generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'detailed' });
    expect(out).toMatch(/you can draw on this without me repeating it\.$/);
  });

  it('third-person shifts pronouns in ABOUT ME and headers', () => {
    const out = generateContextBlock(idn(), pk(), { voice: 'third-person', length: 'standard' });
    expect(out).toContain('The user is Maria');
    expect(out).toMatch(/They run a small bookkeeping business/);
    expect(out).toContain('HOW TO HELP THEM');
    expect(out).toContain('WHAT THEY ARE WORKING TOWARD');
    expect(out).not.toContain("HOW TO HELP ME");
  });

  it('renders RIGHT NOW when set, and folds goals/boundaries/values', () => {
    const identity = idn({
      boundaries: "Don't suggest hiring — not ready",
      values: 'Honesty over hype',
    });
    const pack = pk({
      rightNow: 'Buried in Q2 tax filings',
      goals: 'Take one full weekend off per month',
    });
    const out = generateContextBlock(identity, pack, { voice: 'first-person', length: 'standard' });
    expect(out).toContain('RIGHT NOW');
    expect(out).toContain('Buried in Q2 tax filings');
    expect(out).toContain('Take one full weekend off per month');
    expect(out).toContain("- Don't suggest hiring — not ready");
    expect(out).toContain('- Honesty over hype');
  });

  it('omits MY PEOPLE section entirely when there are no people', () => {
    const out = generateContextBlock(idn(), pk({ people: [] }), { voice: 'first-person', length: 'standard' });
    expect(out).not.toContain('MY PEOPLE');
  });

  it('third-person lead line and ABOUT THE USER header switch voice', () => {
    const out = generateContextBlock(idn(), pk(), { voice: 'third-person', length: 'standard' });
    expect(out).toMatch(/^Use this context when it's materially relevant to the user's request\./);
    expect(out).toContain('ABOUT THE USER');
    expect(out).not.toContain('ABOUT ME');
  });

  it('third-person leaks no first-person pronouns anywhere', () => {
    const identity = idn({
      styles: ['explain-simply'],
      boundaries: "Don't push me — I set my own pace",
      values: 'I value honesty',
    });
    const pack = pk({
      workingOn: "I'm growing my client base and I care about my craft",
      goals: 'I want more time for myself',
      rightNow: "I'm buried in filings",
    });
    const out = generateContextBlock(identity, pack, { voice: 'third-person', length: 'detailed' });
    expect(out).not.toMatch(/\bI\b/);
    expect(out).not.toMatch(/\bmy\b/);
    expect(out).not.toMatch(/\bI'm\b/);
  });

  it('third-person recapitalizes sentences after pronoun shift', () => {
    const out = generateContextBlock(
      idn({ doing: 'I mentor teens. I care about fairness.' }),
      pk(),
      { voice: 'third-person', length: 'compact' },
    );
    expect(out).toContain('They mentor teens. They care about fairness.');
  });

  it('skips a whitespace-only optional field', () => {
    const out = generateContextBlock(idn(), pk({ rightNow: '   ' }), { voice: 'first-person', length: 'standard' });
    expect(out).not.toContain('RIGHT NOW');
  });

  it('renders a person with a name but blank who as just the name', () => {
    const out = generateContextBlock(idn(), pk({ people: [{ name: 'Ada', who: '' }] }), { voice: 'first-person', length: 'standard' });
    expect(out).toContain('Ada');
    expect(out).not.toContain('Ada (');
  });

  it('third-person shifts "I am" and "I was" with correct verb agreement', () => {
    const out = generateContextBlock(
      idn({ doing: 'I am a nurse and I was in the army.' }),
      pk(),
      { voice: 'third-person', length: 'compact' },
    );
    expect(out).toContain('They are a nurse and they were in the army.');
  });

  it('third-person uses THEIR PEOPLE header (MY PEOPLE stays first-person)', () => {
    const third = generateContextBlock(idn(), pk(), { voice: 'third-person', length: 'standard' });
    const first = generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'standard' });
    expect(third).toContain('THEIR PEOPLE');
    expect(third).not.toContain('MY PEOPLE');
    expect(first).toContain('MY PEOPLE');
  });

  it('third-person shifts pronouns inside a person\'s "who" description', () => {
    const out = generateContextBlock(idn(), pk({ people: [{ name: 'Tom', who: 'my husband' }] }), { voice: 'third-person', length: 'standard' });
    expect(out).toContain('Tom (their husband)');
  });

  it('third-person shifts sentence-initial Me and Mine', () => {
    const out = generateContextBlock(
      idn({ doing: 'Me and my sister run the shop. Mine is the night shift.' }),
      pk(),
      { voice: 'third-person', length: 'compact' },
    );
    expect(out).toContain('They and their sister run the shop. Theirs is the night shift.');
  });

  it('does not double the period after a name ending in punctuation', () => {
    const out = generateContextBlock(idn({ name: 'Dr. Ana Ruiz.' }), pk(), { voice: 'first-person', length: 'compact' });
    expect(out).toContain("I'm Dr. Ana Ruiz.");
    expect(out).not.toContain('Ruiz..');
  });

  it('third-person recapitalization leaves abbreviations like e.g. alone', () => {
    const out = generateContextBlock(
      idn({ doing: 'I build tools, e.g. small scripts.' }),
      pk(),
      { voice: 'third-person', length: 'compact' },
    );
    expect(out).toContain('They build tools, e.g. small scripts.');
  });

  // --- New: conditional opening + include-gating ---

  it('opens with a conditional, non-anchoring instruction (first person)', () => {
    const out = generateContextBlock(idn(), pk(), { voice: 'first-person', length: 'standard' });
    expect(out.split('\n')[0]).toBe(
      "Use this context when it's materially relevant to my request. Don't mention personal details unnecessarily.");
  });

  it('third-person opening mirrors it', () => {
    const out = generateContextBlock(idn(), pk(), { voice: 'third-person', length: 'standard' });
    expect(out.split('\n')[0]).toBe(
      "Use this context when it's materially relevant to the user's request. Don't mention their personal details unnecessarily.");
  });

  it('omits ABOUT ME when include.name and include.doing are both false', () => {
    const out = generateContextBlock(idn(), pk({ include: { name: false, doing: false, howToHelp: true } }),
      { voice: 'first-person', length: 'standard' });
    expect(out).not.toMatch(/ABOUT ME/);
  });

  it('omits HOW TO HELP when include.howToHelp is false', () => {
    const out = generateContextBlock(idn({ boundaries: 'no preaching' }),
      pk({ include: { name: true, doing: true, howToHelp: false } }),
      { voice: 'first-person', length: 'standard' });
    expect(out).not.toMatch(/HOW TO HELP/);
    expect(out).not.toMatch(/no preaching/);
  });

  it('includes only name when doing is excluded', () => {
    const out = generateContextBlock(idn(), pk({ include: { name: true, doing: false, howToHelp: true } }),
      { voice: 'first-person', length: 'standard' });
    expect(out).toMatch(/ABOUT ME/);
    expect(out).toMatch(/I'm Maria/);
    expect(out).not.toMatch(/bookkeeping business/);
  });
});
