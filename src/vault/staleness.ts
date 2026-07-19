// Pure helpers for the "keep your answers fresh" nudge. No Date.now here —
// the impure shell (App.tsx) passes `now` in; tests do the same.

const DAY_MS = 24 * 60 * 60 * 1000;

export const STALE_AFTER_MS = 30 * DAY_MS;

export function describeLastUpdated(updatedAt: number, now: number): string {
  const elapsed = now - updatedAt;
  if (elapsed < DAY_MS) return 'today';
  if (elapsed < 2 * DAY_MS) return 'yesterday';
  const days = Math.floor(elapsed / DAY_MS);
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export function isStale(updatedAt: number, now: number): boolean {
  return now - updatedAt >= STALE_AFTER_MS;
}
