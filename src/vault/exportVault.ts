import type { CommStyle, Vault } from './types';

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
 * Pure: render a vault as readable markdown. Populated fields only; empty ones
 * are skipped and no empty headers are emitted. No IO, no Date.now.
 */
export function vaultToMarkdown(vault: Vault): string {
  const sections: string[] = [];

  const title = isBlank(vault.name) ? '# My Context' : `# ${clean(vault.name)}'s Context`;

  // Me (name + doing)
  const meLines: string[] = [];
  if (!isBlank(vault.name)) meLines.push(clean(vault.name));
  if (!isBlank(vault.doing)) meLines.push(clean(vault.doing));
  if (meLines.length) sections.push(section('Me', meLines.join('\n')));

  // My people
  const people = vault.people.filter((p) => !isBlank(p.name));
  if (people.length) {
    const body = people
      .map((p) => (isBlank(p.who) ? `- ${clean(p.name)}` : `- ${clean(p.name)} — ${clean(p.who)}`))
      .join('\n');
    sections.push(section('My people', body));
  }

  // What I'm working toward (workingOn + optional goals)
  const towardLines: string[] = [];
  if (!isBlank(vault.workingOn)) towardLines.push(clean(vault.workingOn));
  if (!isBlank(vault.goals)) towardLines.push(clean(vault.goals));
  if (towardLines.length) {
    sections.push(section("What I'm working toward", towardLines.join('\n')));
  }

  // Right now
  if (!isBlank(vault.rightNow)) sections.push(section('Right now', clean(vault.rightNow)));

  // My style
  const styleLines = vault.styles
    .map((s) => STYLE_LABELS[s])
    .filter(Boolean)
    .map((label) => `- ${label}`);
  if (styleLines.length) sections.push(section('My style', styleLines.join('\n')));

  // My boundaries
  if (!isBlank(vault.boundaries)) sections.push(section('My boundaries', clean(vault.boundaries)));

  // What matters to me
  if (!isBlank(vault.values)) sections.push(section('What matters to me', clean(vault.values)));

  return [title, ...sections].join('\n\n') + '\n';
}

function section(header: string, body: string): string {
  return `## ${header}\n\n${body}`;
}
