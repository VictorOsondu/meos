import type { Identity, Pack } from '../vault/types';

// Same blank/trim discipline as generateContextBlock.ts.
const isBlank = (v?: string): boolean => !v || v.trim() === '';
const clean = (v?: string): string => (v ?? '').trim();
// Answers are quoted inside a sentence; drop their own trailing punctuation
// so starters don't read `..."messages.".`
const quotable = (v?: string): string => clean(v).replace(/[.!?]+$/, '');

const MAX = 5;

// Deterministic "things to ask your AI this week". No IO, no Date.now, no
// randomness. The user has already installed their Context Block, so these
// assume that context and just work. Personalized starters come first (in a
// sensible priority order), then generic-but-useful fallbacks fill any gap so
// even a sparse vault reaches at least a few ideas.
export function generatePromptStarters(identity: Identity, pack: Pack): string[] {
  const starters: string[] = [];

  if (!isBlank(pack.workingOn)) {
    starters.push(
      `Help me make a simple plan for this week to move toward: "${quotable(pack.workingOn)}".`,
    );
  }

  if (!isBlank(pack.rightNow)) {
    starters.push(
      `I'm dealing with this right now: "${quotable(pack.rightNow)}". Help me figure out the two most important things to focus on today.`,
    );
  }

  if (!isBlank(pack.goals)) {
    starters.push(
      `Given my goals, what's one small step I could take this week toward "${quotable(pack.goals)}"?`,
    );
  }

  const firstPerson = pack.people.find((p) => !isBlank(p.name));
  if (firstPerson) {
    starters.push(
      `Help me write a short, warm message to ${clean(firstPerson.name)}.`,
    );
  }

  if (!isBlank(identity.doing)) {
    starters.push('Suggest three ways AI could save me time in my work.');
  }

  // Always-available generic fallbacks — used to reach at least 3 when the
  // vault is sparse.
  const fallbacks = [
    'What’s one thing I could ask you that would actually help me this week?',
    'Explain something I should understand about using AI well, in plain language.',
  ];
  for (const f of fallbacks) {
    if (starters.length >= MAX) break;
    starters.push(f);
  }

  return starters.slice(0, MAX);
}
