import type { Identity, IdentityInclude, OnboardingDraft, Pack, Vault } from './types';

export const DEFAULT_INCLUDE: IdentityInclude = { name: true, doing: true, howToHelp: true };

export function createPack(label: string, now: number, id: string): Pack {
  return {
    id, label, people: [], workingOn: '', goals: undefined, rightNow: undefined,
    include: { ...DEFAULT_INCLUDE }, updatedAt: now, reviewedAt: now,
  };
}

export function clonePack(src: Pack, label: string, now: number, id: string): Pack {
  return {
    id, label,
    people: src.people.map((p) => ({ ...p })),
    workingOn: src.workingOn, goals: src.goals, rightNow: src.rightNow,
    include: { ...src.include },
    updatedAt: now, reviewedAt: now,
  };
}

export function markReviewed(pack: Pack, now: number): Pack {
  return { ...pack, reviewedAt: now };
}

export function buildInitialVault(draft: OnboardingDraft, now: number, id: string): Vault {
  const identity: Identity = {
    name: draft.name, doing: draft.doing, styles: draft.styles,
    boundaries: draft.boundaries, values: draft.values,
  };
  const pack: Pack = {
    id, label: 'Everyday',
    people: draft.people, workingOn: draft.workingOn, goals: draft.goals, rightNow: draft.rightNow,
    include: { ...DEFAULT_INCLUDE }, updatedAt: now, reviewedAt: now,
  };
  return { identity, packs: [pack], activePackId: id, updatedAt: now };
}

// Merge an onboarding draft back into a vault: identity fields plus the active
// pack's situational fields. Non-active packs are left byte-identical; the active
// pack keeps its id/label/include and gets a fresh updatedAt/reviewedAt (an edit
// counts as a review). Pure — the caller supplies `now`.
export function applyDraftToVault(vault: Vault, draft: OnboardingDraft, now: number): Vault {
  const identity: Identity = {
    name: draft.name, doing: draft.doing, styles: draft.styles,
    boundaries: draft.boundaries, values: draft.values,
  };
  const packs = vault.packs.map((p) =>
    p.id === vault.activePackId
      ? {
          ...p,
          people: draft.people,
          workingOn: draft.workingOn,
          goals: draft.goals,
          rightNow: draft.rightNow,
          updatedAt: now,
          reviewedAt: now,
        }
      : p,
  );
  return { identity, packs, activePackId: vault.activePackId, updatedAt: now };
}

export function migrateVault(raw: unknown, now: number, id: string): Vault {
  // Light detection only — the store holds our own trusted writes (unlike parseBackup,
  // which fully validates untrusted input). An EMPTY packs array falls through to the
  // legacy rebuild so a corrupted record can't yield a pack-less vault.
  if (isRecord(raw) && Array.isArray((raw as { packs?: unknown }).packs)
      && (raw as { packs: unknown[] }).packs.length > 0) {
    return raw as unknown as Vault; // already new shape
  }
  const r = (isRecord(raw) ? raw : {}) as Record<string, unknown>;
  const identity: Identity = {
    name: str(r.name), doing: str(r.doing),
    styles: Array.isArray(r.styles) ? (r.styles as Identity['styles']) : [],
    boundaries: optStr(r.boundaries), values: optStr(r.values),
  };
  const stamp = typeof r.updatedAt === 'number' ? r.updatedAt : now;
  const pack: Pack = {
    id, label: 'Everyday',
    people: Array.isArray(r.people) ? (r.people as Pack['people']) : [],
    workingOn: str(r.workingOn), goals: optStr(r.goals), rightNow: optStr(r.rightNow),
    include: { ...DEFAULT_INCLUDE }, updatedAt: stamp, reviewedAt: stamp,
  };
  return { identity, packs: [pack], activePackId: id, updatedAt: now };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function str(v: unknown): string { return typeof v === 'string' ? v : ''; }
function optStr(v: unknown): string | undefined { return typeof v === 'string' ? v : undefined; }
