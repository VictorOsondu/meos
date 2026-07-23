import { describe, expect, it } from 'vitest';
import { vaultToMarkdown } from './exportVault';
import type { Identity, Pack } from './types';

const mariaIdentity: Identity = {
  name: 'Maria',
  doing: 'nurse, back at school for a CS degree',
  styles: ['short-direct', 'explain-simply'],
  boundaries: "don't sugarcoat feedback",
  values: 'honesty over comfort',
};

const include = { name: true, doing: true, howToHelp: true };

const schoolPack: Pack = {
  id: 'school',
  label: 'School',
  people: [
    { name: 'Tom', who: 'husband' },
    { name: 'Ada', who: 'daughter, 7' },
  ],
  workingOn: 'finishing my data structures course',
  goals: 'switch into healthcare software',
  rightNow: 'exam week, low on sleep',
  include,
  updatedAt: 0,
  reviewedAt: 0,
};

describe('vaultToMarkdown', () => {
  it('renders identity once (heading, human style labels) plus a pack section with people and workingOn', () => {
    const md = vaultToMarkdown(mariaIdentity, [schoolPack]);
    expect(md).toContain('# ');
    expect(md).toContain('## School');
    expect(md).toContain('Tom — husband');
    expect(md).toContain('Short & direct');
    expect(md).not.toContain('short-direct');
    expect(md).toContain('finishing my data structures course');
  });

  it('renders identity exactly once even with two packs, and both pack sections', () => {
    const workPack: Pack = {
      id: 'work',
      label: 'Work',
      people: [{ name: 'Priya', who: 'manager' }],
      workingOn: 'shipping the intake redesign',
      goals: 'get promoted to senior',
      rightNow: 'sprint crunch',
      include,
      updatedAt: 0,
      reviewedAt: 0,
    };
    const md = vaultToMarkdown(mariaIdentity, [schoolPack, workPack]);

    // Identity appears once.
    expect(md.match(/# Maria's Context/g)?.length).toBe(1);
    expect(md.match(/## How to help me/g)?.length).toBe(1);

    // Both pack labels + their situational content render.
    expect(md).toContain('## School');
    expect(md).toContain('## Work');
    expect(md).toContain('finishing my data structures course');
    expect(md).toContain('shipping the intake redesign');
    expect(md).toContain('Tom — husband');
    expect(md).toContain('Priya — manager');
  });

  it('skips empty people[] and missing rightNow within a pack', () => {
    const md = vaultToMarkdown(
      { name: 'Sam', doing: 'writer', styles: ['casual'] },
      [
        {
          id: 'p',
          label: 'Personal',
          people: [],
          workingOn: 'a novel',
          include,
          updatedAt: 0,
          reviewedAt: 0,
        },
      ],
    );
    expect(md).not.toContain('My people');
    expect(md).not.toContain('Right now');
  });

  it('skips blank/whitespace-only optional identity fields', () => {
    const md = vaultToMarkdown(
      { name: 'Sam', doing: 'writer', styles: ['casual'], boundaries: '   ' },
      [
        {
          id: 'p',
          label: 'Personal',
          people: [],
          workingOn: 'a novel',
          include,
          updatedAt: 0,
          reviewedAt: 0,
        },
      ],
    );
    expect(md).not.toContain('My boundaries');
  });
});
