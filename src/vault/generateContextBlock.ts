import type { BlockOptions, CommStyle, Vault } from './types';

const STYLE_PHRASES: Record<CommStyle, string> = {
  'short-direct': 'Be brief and direct',
  'no-fluff': 'no fluff, no filler, no preaching',
  'warm-encouraging': 'Be warm and encouraging',
  'detailed-thorough': 'Be thorough and detailed',
  'casual': 'Keep it casual',
  'explain-simply': "Explain things simply — I'm new to this",
};

function subjectVerbFor(voice: BlockOptions['voice']): string {
  return voice === 'first-person' ? "I'm" : 'The user is';
}

const isBlank = (v?: string): boolean => !v || v.trim() === '';
const clean = (v?: string): string => (v ?? '').trim();
const capFirst = (v: string): string =>
  v ? v.charAt(0).toUpperCase() + v.slice(1) : v;

export function generateContextBlock(vault: Vault, options: BlockOptions): string {
  const subjectVerb = subjectVerbFor(options.voice);
  const { voice, length } = options;
  const shift = (t: string) => voiceShift(t, voice);

  const sections: string[] = [];

  // ABOUT ME — build from name + doing so it reads naturally in both voices.
  const aboutLines: string[] = [];
  if (!isBlank(vault.name) || !isBlank(vault.doing)) {
    const lead = isBlank(vault.name) ? '' : `${subjectVerb} ${clean(vault.name)}.`;
    let doing = isBlank(vault.doing) ? '' : shift(clean(vault.doing));
    // Capitalize the sentence start when it follows the name lead.
    if (doing && lead) doing = doing.charAt(0).toUpperCase() + doing.slice(1);
    aboutLines.push([lead, doing].filter(Boolean).join(' '));
  }
  if (aboutLines.length) {
    const header = voice === 'first-person' ? 'ABOUT ME' : 'ABOUT THE USER';
    sections.push(section(header, aboutLines.join('\n')));
  }

  if (length !== 'compact') {
    // MY PEOPLE
    const people = vault.people.filter((p) => !isBlank(p.name));
    if (people.length) {
      const rendered = people.map((p) =>
        isBlank(p.who) ? clean(p.name) : `${clean(p.name)} (${clean(p.who)})`,
      );
      sections.push(section('MY PEOPLE', rendered.join('\n')));
    }

    // WHAT I'M WORKING TOWARD (workingOn + optional goals)
    const towardParts: string[] = [];
    if (!isBlank(vault.workingOn)) towardParts.push(shift(clean(vault.workingOn)));
    if (!isBlank(vault.goals)) towardParts.push(shift(clean(vault.goals)));
    if (towardParts.length) {
      const header = voice === 'first-person'
        ? "WHAT I'M WORKING TOWARD"
        : 'WHAT THEY ARE WORKING TOWARD';
      sections.push(section(header, towardParts.join('\n')));
    }

    // RIGHT NOW (only if set)
    if (!isBlank(vault.rightNow)) {
      sections.push(section('RIGHT NOW', shift(clean(vault.rightNow))));
    }
  }

  // HOW TO HELP ME (styles + optional boundaries + values)
  // Capitalize each bullet's first letter so the list reads consistently
  // regardless of voice (style phrases are authored in mixed case).
  const bullet = (t: string) => `- ${capFirst(shift(t))}`;
  const helpBullets: string[] = [];
  for (const s of vault.styles) {
    const phrase = STYLE_PHRASES[s];
    if (phrase) helpBullets.push(bullet(phrase));
  }
  if (!isBlank(vault.boundaries)) helpBullets.push(bullet(clean(vault.boundaries)));
  if (!isBlank(vault.values)) helpBullets.push(bullet(clean(vault.values)));
  if (helpBullets.length) {
    const header = voice === 'first-person' ? 'HOW TO HELP ME' : 'HOW TO HELP THEM';
    sections.push(section(header, helpBullets.join('\n')));
  }

  const lead = voice === 'first-person'
    ? 'Use this context in every response unless I say otherwise.'
    : 'Use this context in every response unless the user says otherwise.';
  let out = [lead, ...sections].join('\n\n');

  if (length === 'detailed') {
    const closing = voice === 'first-person'
      ? 'When a task touches my work, people, or plans, assume this context without me repeating it.'
      : 'When a task touches their work, people, or plans, assume this context without them repeating it.';
    out += `\n\n${closing}`;
  }

  return out;
}

function section(header: string, body: string): string {
  return `${header}\n${body}`;
}

// Free-text/style fields are authored first-person ("I run...", "I'm new to this").
// For third-person, shift first-person pronouns to third-person and recapitalize
// sentence starts so it reads naturally.
function voiceShift(text: string, voice: BlockOptions['voice']): string {
  if (voice === 'first-person') return text;
  const shifted = text
    // Ordered: contractions and multi-char forms before bare I / my.
    .replace(/\bI'm\b/g, 'they are')
    .replace(/\bI've\b/g, 'they have')
    .replace(/\bI'll\b/g, 'they will')
    .replace(/\bI'd\b/g, "they'd")
    .replace(/\bmyself\b/g, 'themselves')
    .replace(/\bmine\b/g, 'theirs')
    .replace(/\bI\b/g, 'they')
    .replace(/\bmy\b/g, 'their')
    .replace(/\bMy\b/g, 'Their')
    .replace(/\bme\b/g, 'them');
  return recapitalize(shifted);
}

// Recapitalize the first letter at string start and after sentence terminators.
function recapitalize(text: string): string {
  return text
    .replace(/^\s*[a-z]/, (m) => m.toUpperCase())
    .replace(/([.!?]\s+)([a-z])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}
