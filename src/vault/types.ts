export type CommStyle =
  | 'short-direct' | 'warm-encouraging' | 'detailed-thorough'
  | 'casual' | 'no-fluff' | 'explain-simply';

export interface Person { name: string; who: string; } // e.g. { name: 'Tom', who: 'husband, shift worker' }

export interface Identity {
  name: string;
  doing: string;
  styles: CommStyle[];
  boundaries?: string;
  values?: string;
}

export interface IdentityInclude {
  name: boolean;
  doing: boolean;
  howToHelp: boolean; // styles + boundaries + values as one unit
}

export interface Pack {
  id: string;
  label: string;
  people: Person[];
  workingOn: string;
  goals?: string;
  rightNow?: string;
  include: IdentityInclude;
  updatedAt: number;  // last edit
  reviewedAt: number; // last edit OR explicit "mark reviewed" -> drives freshness
}

export interface Vault {
  identity: Identity;
  packs: Pack[];
  activePackId: string;
  updatedAt: number;
}

// Onboarding answers are the same friendly Q&A as before - decoupled from Vault
// so onboarding code is untouched. buildInitialVault() (a later task) splits this
// into identity + first pack.
export interface OnboardingDraft {
  name: string;
  doing: string;
  people: Person[];
  workingOn: string;
  styles: CommStyle[];
  goals?: string;
  rightNow?: string;
  boundaries?: string;
  values?: string;
}

export interface BlockOptions {
  voice: 'first-person' | 'third-person';
  length: 'compact' | 'standard' | 'detailed';
}
