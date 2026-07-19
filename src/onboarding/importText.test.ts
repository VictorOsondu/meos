import { describe, it, expect } from 'vitest';
import { parseImportedText } from './importText';

describe('parseImportedText', () => {
  it('extracts name and doing from a resume with a Summary heading', () => {
    const text =
      'Maria Gomez\nSummary\nExperienced bookkeeper running a small practice for local shops.';
    const result = parseImportedText(text);
    expect(result.name).toBe('Maria Gomez');
    expect(result.doing).toContain('bookkeeper');
  });

  it('omits name when the first line is an email', () => {
    const result = parseImportedText(
      'maria@example.com\nExperienced bookkeeper running a small local practice.',
    );
    expect(result.name).toBeUndefined();
  });

  it('omits name when the first line contains digits', () => {
    const result = parseImportedText(
      'Agent 007\nExperienced bookkeeper running a small local practice today.',
    );
    expect(result.name).toBeUndefined();
  });

  it('falls back to the first substantial line for doing when no heading', () => {
    const text =
      'Jordan Lee\nExperienced product designer focused on calm, humane software.';
    const result = parseImportedText(text);
    expect(result.name).toBe('Jordan Lee');
    expect(result.doing).toContain('product designer');
  });

  it('caps a long doing at ~400 chars without a mid-word cut', () => {
    const long = 'word '.repeat(200).trim();
    const result = parseImportedText(`Ann Smith\nSummary\n${long}`);
    expect(result.doing).toBeDefined();
    expect(result.doing!.length).toBeLessThanOrEqual(400);
    // No mid-word cut: last token is a whole word.
    expect(result.doing!.endsWith('word')).toBe(true);
  });

  it('returns {} for empty or whitespace input', () => {
    expect(parseImportedText('')).toEqual({});
    expect(parseImportedText('   \n\t  \n ')).toEqual({});
  });

  it('is deterministic for the same input', () => {
    const text =
      'Maria Gomez\nProfile\nExperienced bookkeeper running a small local practice.';
    expect(parseImportedText(text)).toEqual(parseImportedText(text));
  });

  it('omits doing when nothing substantial is present', () => {
    const result = parseImportedText('Kai Ono\nHi.\nBye.');
    expect(result.name).toBe('Kai Ono');
    expect(result.doing).toBeUndefined();
  });

  it('never returns empty strings', () => {
    const result = parseImportedText('Sam Roe');
    for (const v of Object.values(result)) {
      expect(v).not.toBe('');
    }
  });

  it('does not treat a "Resume" header as the name; uses the next line', () => {
    const text =
      'Resume\nJane Doe\nSummary\nI help small businesses with taxes and bookkeeping.';
    const result = parseImportedText(text);
    expect(result.name).toBe('Jane Doe');
  });

  it('does not treat "Curriculum Vitae" or "Professional Summary" as a name', () => {
    expect(parseImportedText('Curriculum Vitae').name).toBeUndefined();
    expect(
      parseImportedText('Professional Summary\nExperienced designer of calm software tools.')
        .name,
    ).toBeUndefined();
  });
});
