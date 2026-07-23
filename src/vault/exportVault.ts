import type { CommStyle, Identity, Pack } from './types';

const STYLE_LABELS: Record<CommStyle, string> = {
  'short-direct': 'Short & direct',
  'warm-encouraging': 'Warm & encouraging',
  'detailed-thorough': 'Detailed & thorough',
  casual: 'Casual',
  'no-fluff': 'No fluff',
  'explain-simply': 'Explain simply',
};

const isBlank = (v?: string): boolean => !v || v.trim() === '';
const clean = (v?: string): string => (v ?? '').trim();

/**
 * Pure: render identity + all packs as readable markdown. This is the user's
 * full personal export ("download my stuff"), so it renders EVERY pack and does
 * NOT apply per-pack `include` gating (that gating is only for the pasteable
 * Context Block). Populated fields only; empty ones are skipped and no empty
 * headers are emitted. No IO, no Date.now.
 */
export function vaultToMarkdown(identity: Identity, packs: Pack[]): string {
  const sections: string[] = [];

  const title = isBlank(identity.name)
    ? '# My Context'
    : `# ${clean(identity.name)}'s Context`;

  // Me (name + doing) — identity, rendered once.
  const meLines: string[] = [];
  if (!isBlank(identity.name)) meLines.push(clean(identity.name));
  if (!isBlank(identity.doing)) meLines.push(clean(identity.doing));
  if (meLines.length) sections.push(section('Me', meLines.join('\n')));

  // How to help me (styles + optional boundaries + values) — identity, once.
  const helpLines: string[] = [];
  for (const s of identity.styles) {
    const label = STYLE_LABELS[s];
    if (label) helpLines.push(`- ${label}`);
  }
  if (!isBlank(identity.boundaries)) helpLines.push(`- ${clean(identity.boundaries)}`);
  if (!isBlank(identity.values)) helpLines.push(`- ${clean(identity.values)}`);
  if (helpLines.length) sections.push(section('How to help me', helpLines.join('\n')));

  // Each pack as its own section (ungated).
  for (const pack of packs) {
    sections.push(packSection(pack));
  }

  return [title, ...sections].join('\n\n') + '\n';
}

function packSection(pack: Pack): string {
  const lines: string[] = [];

  // My people
  const people = pack.people.filter((p) => !isBlank(p.name));
  if (people.length) {
    const body = people
      .map((p) => (isBlank(p.who) ? `- ${clean(p.name)}` : `- ${clean(p.name)} — ${clean(p.who)}`))
      .join('\n');
    lines.push(sub('My people', body));
  }

  // What I'm working toward (workingOn + optional goals)
  const towardLines: string[] = [];
  if (!isBlank(pack.workingOn)) towardLines.push(clean(pack.workingOn));
  if (!isBlank(pack.goals)) towardLines.push(clean(pack.goals));
  if (towardLines.length) {
    lines.push(sub("What I'm working toward", towardLines.join('\n')));
  }

  // Right now
  if (!isBlank(pack.rightNow)) lines.push(sub('Right now', clean(pack.rightNow)));

  const heading = isBlank(pack.label) ? '## Pack' : `## ${clean(pack.label)}`;
  return [heading, ...lines].join('\n\n');
}

function section(header: string, body: string): string {
  return `## ${header}\n\n${body}`;
}

function sub(header: string, body: string): string {
  return `### ${header}\n\n${body}`;
}
