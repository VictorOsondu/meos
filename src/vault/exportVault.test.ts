import { describe, expect, it } from 'vitest';
import { vaultToMarkdown } from './exportVault';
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
  updatedAt: 0,
};

describe('vaultToMarkdown', () => {
  it('renders a populated vault with heading, people, human style labels, and workingOn', () => {
    const md = vaultToMarkdown(maria);
    expect(md).toContain('# ');
    expect(md).toContain('## My people');
    expect(md).toContain('Tom — husband');
    expect(md).toContain('Short & direct');
    expect(md).not.toContain('short-direct');
    expect(md).toContain('finishing my data structures course');
  });

  it('skips empty people[] and missing rightNow sections', () => {
    const md = vaultToMarkdown({
      name: 'Sam',
      doing: 'writer',
      people: [],
      workingOn: 'a novel',
      styles: ['casual'],
      updatedAt: 0,
    });
    expect(md).not.toContain('## My people');
    expect(md).not.toContain('## Right now');
  });

  it('skips blank/whitespace-only optional fields', () => {
    const md = vaultToMarkdown({
      name: 'Sam',
      doing: 'writer',
      people: [],
      workingOn: 'a novel',
      styles: ['casual'],
      boundaries: '   ',
      updatedAt: 0,
    });
    expect(md).not.toContain('## My boundaries');
  });
});
