export type CommStyle =
  | 'short-direct' | 'warm-encouraging' | 'detailed-thorough'
  | 'casual' | 'no-fluff' | 'explain-simply';

export interface Person { name: string; who: string; } // e.g. { name: 'Tom', who: 'husband, shift worker' }

export interface Vault {
  name: string;
  doing: string;                // what they do
  people: Person[];
  workingOn: string;            // one thing in progress
  styles: CommStyle[];          // multi-select
  goals?: string;               // optional (later sessions)
  rightNow?: string;            // optional
  boundaries?: string;          // optional
  values?: string;              // optional
  updatedAt: number;            // set by caller; never call Date.now inside pure fns
}

// In-progress onboarding answers, persisted so an interrupted user can resume.
export type OnboardingDraft = Omit<Vault, 'updatedAt'>;

export interface BlockOptions {
  voice: 'first-person' | 'third-person';
  length: 'compact' | 'standard' | 'detailed';
}
