// Local, deterministic, best-effort extraction of a name + "what you do" line
// from pasted resume/bio text. No AI, no network — pure heuristics the user
// reviews and edits. Never returns empty strings; omits keys it can't fill.

export interface ImportedFields {
  name?: string;
  doing?: string;
}

const HEADINGS = ['summary', 'about', 'about me', 'profile', 'objective', 'bio'];
const DOING_CAP = 400;
// A "name" allows letters (incl. accents), spaces, hyphens, periods, apostrophes.
const NAME_RE = /^[\p{L} .'-]+$/u;
const MIN_DOING_LEN = 40;

function looksLikeName(line: string): boolean {
  if (line.length > 60) return false;
  if (line.includes('@')) return false;
  if (/https?:\/\//i.test(line)) return false;
  if (/\d/.test(line)) return false;
  if (!NAME_RE.test(line)) return false;
  const words = line.split(/\s+/).filter(Boolean);
  return words.length >= 1 && words.length <= 5;
}

function isHeading(line: string): boolean {
  const norm = line.replace(/[:\s]+$/, '').trim().toLowerCase();
  return HEADINGS.includes(norm);
}

// Trim to at most `cap` chars on a word boundary (no mid-word cut, no ellipsis).
function capOnWord(text: string, cap: number): string {
  if (text.length <= cap) return text;
  const slice = text.slice(0, cap);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 0 ? slice.slice(0, lastSpace) : slice;
  return cut.trim();
}

export function parseImportedText(text: string): ImportedFields {
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return {};

  const result: ImportedFields = {};

  // name: first line, only if it looks like a name.
  const first = lines[0];
  const hasName = looksLikeName(first);
  if (hasName) result.name = first;

  // doing: prefer the line(s) after a heading; else first substantial line
  // after the name.
  let doing: string | undefined;

  const headingIdx = lines.findIndex(isHeading);
  if (headingIdx !== -1 && headingIdx + 1 < lines.length) {
    doing = lines[headingIdx + 1];
  } else {
    const startIdx = hasName ? 1 : 0;
    doing = lines
      .slice(startIdx)
      .find((l) => !isHeading(l) && l.length >= MIN_DOING_LEN);
  }

  if (doing) {
    const capped = capOnWord(doing.trim(), DOING_CAP);
    if (capped) result.doing = capped;
  }

  return result;
}
