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
