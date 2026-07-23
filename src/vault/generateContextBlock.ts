import type { BlockOptions, CommStyle, Identity, Pack } from './types';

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

export function generateContextBlock(identity: Identity, pack: Pack, options: BlockOptions): string {
  const subjectVerb = subjectVerbFor(options.voice);
  const { voice, length } = options;
  const shift = (t: string) => voiceShift(t, voice);
  const inc = pack.include;

  const sections: string[] = [];

  // ABOUT ME — gated by include.name / include.doing.
  const aboutName = inc.name ? clean(identity.name) : '';
  const aboutDoing = inc.doing ? clean(identity.doing) : '';
  if (!isBlank(aboutName) || !isBlank(aboutDoing)) {
    const lead = isBlank(aboutName) ? '' : `${subjectVerb} ${aboutName.replace(/\.+$/, '')}.`;
    let doing = isBlank(aboutDoing) ? '' : shift(aboutDoing);
    // Capitalize the sentence start when it follows the name lead.
    if (doing && lead) doing = doing.charAt(0).toUpperCase() + doing.slice(1);
    const header = voice === 'first-person' ? 'ABOUT ME' : 'ABOUT THE USER';
    sections.push(section(header, [lead, doing].filter(Boolean).join(' ')));
  }

  if (length !== 'compact') {
    // MY PEOPLE — the "who" text is user-authored first-person ("my husband"),
    // so shift pronouns but skip recapitalization inside the parenthetical.
    const people = pack.people.filter((p) => !isBlank(p.name));
    if (people.length) {
      const rendered = people.map((p) =>
        isBlank(p.who)
          ? clean(p.name)
          : `${clean(p.name)} (${shiftPronouns(clean(p.who), voice)})`,
      );
      const header = voice === 'first-person' ? 'MY PEOPLE' : 'THEIR PEOPLE';
      sections.push(section(header, rendered.join('\n')));
    }

    // WHAT I'M WORKING TOWARD (workingOn + optional goals)
    const towardParts: string[] = [];
    if (!isBlank(pack.workingOn)) towardParts.push(shift(clean(pack.workingOn)));
    if (!isBlank(pack.goals)) towardParts.push(shift(clean(pack.goals)));
    if (towardParts.length) {
      const header = voice === 'first-person'
        ? "WHAT I'M WORKING TOWARD"
        : 'WHAT THEY ARE WORKING TOWARD';
      sections.push(section(header, towardParts.join('\n')));
    }

    // RIGHT NOW (only if set)
    if (!isBlank(pack.rightNow)) {
      sections.push(section('RIGHT NOW', shift(clean(pack.rightNow))));
    }
  }

  // HOW TO HELP ME (styles + optional boundaries + values) — gated by include.howToHelp.
  // Capitalize each bullet's first letter so the list reads consistently
  // regardless of voice (style phrases are authored in mixed case).
  if (inc.howToHelp) {
    const bullet = (t: string) => `- ${capFirst(shift(t))}`;
    const helpBullets: string[] = [];
    for (const s of identity.styles) {
      const phrase = STYLE_PHRASES[s];
      if (phrase) helpBullets.push(bullet(phrase));
    }
    if (!isBlank(identity.boundaries)) helpBullets.push(bullet(clean(identity.boundaries)));
    if (!isBlank(identity.values)) helpBullets.push(bullet(clean(identity.values)));
    if (helpBullets.length) {
      const header = voice === 'first-person' ? 'HOW TO HELP ME' : 'HOW TO HELP THEM';
      sections.push(section(header, helpBullets.join('\n')));
    }
  }

  const lead = voice === 'first-person'
    ? "Use this context when it's materially relevant to my request. Don't mention personal details unnecessarily."
    : "Use this context when it's materially relevant to the user's request. Don't mention their personal details unnecessarily.";
  let out = [lead, ...sections].join('\n\n');

  if (length === 'detailed') {
    const closing = voice === 'first-person'
      ? 'When a task touches my work, people, or plans, you can draw on this without me repeating it.'
      : 'When a task touches their work, people, or plans, you can draw on this without them repeating it.';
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
  return recapitalize(shiftPronouns(text, voice));
}

function shiftPronouns(text: string, voice: BlockOptions['voice']): string {
  if (voice === 'first-person') return text;
  return text
    // Ordered: multi-word be-verb forms and contractions before bare I / my,
    // so verb agreement holds ("I am" → "they are", not "they am").
    .replace(/\bI am\b/g, 'they are')
    .replace(/\bI was\b/g, 'they were')
    .replace(/\bI'm\b/g, 'they are')
    .replace(/\bI've\b/g, 'they have')
    .replace(/\bI'll\b/g, 'they will')
    .replace(/\bI'd\b/g, "they'd")
    .replace(/\bmyself\b/gi, 'themselves')
    .replace(/\bmine\b/g, 'theirs')
    .replace(/\bMine\b/g, 'Theirs')
    .replace(/\bI\b/g, 'they')
    .replace(/\bmy\b/g, 'their')
    .replace(/\bMy\b/g, 'Their')
    // Sentence-initial "Me and..." is the colloquial subject form.
    .replace(/\bMe\b/g, 'they')
    .replace(/\bme\b/g, 'them');
}

// Recapitalize the first letter at string start and after sentence terminators.
// Abbreviation guard: "e.g. small" / "i.e. small" must not become "e.g. Small".
function recapitalize(text: string): string {
  return text
    .replace(/^\s*[a-z]/, (m) => m.toUpperCase())
    .replace(
      /(?<!\be\.g)(?<!\bi\.e)([.!?]\s+)([a-z])/g,
      (_, sep: string, ch: string) => sep + ch.toUpperCase(),
    );
}
