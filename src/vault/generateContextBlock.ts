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

export function generateContextBlock(vault: Vault, options: BlockOptions): string {
  const subjectVerb = subjectVerbFor(options.voice);
  const { length } = options;

  const sections: string[] = [];

  // ABOUT ME — build from name + doing so it reads naturally in both voices.
  const aboutLines: string[] = [];
  if (!isBlank(vault.name) || !isBlank(vault.doing)) {
    const lead = isBlank(vault.name) ? '' : `${subjectVerb} ${vault.name.trim()}.`;
    let doing = isBlank(vault.doing) ? '' : voiceShift(vault.doing.trim(), options.voice);
    // Capitalize the sentence start when it follows the name lead.
    if (doing && lead) doing = doing.charAt(0).toUpperCase() + doing.slice(1);
    aboutLines.push([lead, doing].filter(Boolean).join(' '));
  }
  if (aboutLines.length) {
    sections.push(section('ABOUT ME', aboutLines.join('\n')));
  }

  if (length !== 'compact') {
    // MY PEOPLE
    const people = vault.people.filter((p) => !isBlank(p.name));
    if (people.length) {
      const rendered = people.map((p) =>
        isBlank(p.who) ? p.name.trim() : `${p.name.trim()} (${p.who.trim()})`,
      );
      sections.push(section('MY PEOPLE', rendered.join('\n')));
    }

    // WHAT I'M WORKING TOWARD (workingOn + optional goals)
    const towardParts: string[] = [];
    if (!isBlank(vault.workingOn)) towardParts.push(vault.workingOn.trim());
    if (!isBlank(vault.goals)) towardParts.push(vault.goals!.trim());
    if (towardParts.length) {
      const header = options.voice === 'first-person'
        ? "WHAT I'M WORKING TOWARD"
        : 'WHAT THEY ARE WORKING TOWARD';
      sections.push(section(header, towardParts.join('\n')));
    }

    // RIGHT NOW (only if set)
    if (!isBlank(vault.rightNow)) {
      sections.push(section('RIGHT NOW', vault.rightNow!.trim()));
    }
  }

  // HOW TO HELP ME (styles + optional boundaries + values)
  const helpBullets: string[] = [];
  for (const s of vault.styles) {
    const phrase = STYLE_PHRASES[s];
    if (phrase) helpBullets.push(`- ${phrase}`);
  }
  if (!isBlank(vault.boundaries)) helpBullets.push(`- ${vault.boundaries!.trim()}`);
  if (!isBlank(vault.values)) helpBullets.push(`- ${vault.values!.trim()}`);
  if (helpBullets.length) {
    const header = options.voice === 'first-person' ? 'HOW TO HELP ME' : 'HOW TO HELP THEM';
    sections.push(section(header, helpBullets.join('\n')));
  }

  const lead = 'Use this context in every response unless I say otherwise.';
  let out = [lead, ...sections].join('\n\n');

  if (length === 'detailed') {
    const closing = options.voice === 'first-person'
      ? 'When a task touches my work, people, or plans, assume this context without me repeating it.'
      : 'When a task touches their work, people, or plans, assume this context without them repeating it.';
    out += `\n\n${closing}`;
  }

  return out;
}

function section(header: string, body: string): string {
  return `${header}\n${body}`;
}

// The `doing` field is authored first-person ("I run..."). For third-person,
// lightly shift leading first-person pronouns to third-person so it reads naturally.
function voiceShift(text: string, voice: BlockOptions['voice']): string {
  if (voice === 'first-person') return text;
  return text
    .replace(/\bI'm\b/g, 'they are')
    .replace(/\bI've\b/g, 'they have')
    .replace(/\bI'll\b/g, 'they will')
    .replace(/\bI\b/g, 'they')
    .replace(/\bmy\b/g, 'their')
    .replace(/\bMy\b/g, 'Their')
    .replace(/\bme\b/g, 'them');
}
