import { describe, it, expect } from 'vitest';
import { describeLastUpdated, isStale, STALE_AFTER_MS } from './staleness';

const DAY = 24 * 60 * 60 * 1000;
const now = 1_800_000_000_000;

describe('describeLastUpdated', () => {
  it('says "today" within the first day', () => {
    expect(describeLastUpdated(now - 1000, now)).toBe('today');
    expect(describeLastUpdated(now, now)).toBe('today');
  });

  it('says "yesterday" between 1 and 2 days', () => {
    expect(describeLastUpdated(now - DAY - 1000, now)).toBe('yesterday');
  });

  it('counts days up to two weeks', () => {
    expect(describeLastUpdated(now - 5 * DAY, now)).toBe('5 days ago');
    expect(describeLastUpdated(now - 13 * DAY, now)).toBe('13 days ago');
  });

  it('counts weeks up to two months', () => {
    expect(describeLastUpdated(now - 21 * DAY, now)).toBe('3 weeks ago');
  });

  it('counts months beyond that', () => {
    expect(describeLastUpdated(now - 95 * DAY, now)).toBe('3 months ago');
  });

  it('treats a future timestamp as today (clock skew guard)', () => {
    expect(describeLastUpdated(now + DAY, now)).toBe('today');
  });
});

describe('isStale', () => {
  it('is fresh under 30 days and stale at or beyond', () => {
    expect(isStale(now - 29 * DAY, now)).toBe(false);
    expect(isStale(now - 30 * DAY, now)).toBe(true);
  });

  it('exports the threshold used', () => {
    expect(STALE_AFTER_MS).toBe(30 * DAY);
  });
});
