import type { CommStyle, Person, Vault } from './types';

const APP_TAG = 'context-vault';
const BACKUP_VERSION = 1;

const VALID_STYLES: readonly CommStyle[] = [
  'short-direct',
  'warm-encouraging',
  'detailed-thorough',
  'casual',
  'no-fluff',
  'explain-simply',
];

interface BackupEnvelope {
  app: string;
  version: number;
  vault: Vault;
}

/**
 * Pure: serialize a vault into a versioned backup envelope as pretty JSON.
 * Round-trips with parseBackup. No IO, no Date.now.
 */
export function vaultToBackupJson(vault: Vault): string {
  const envelope: BackupEnvelope = {
    app: APP_TAG,
    version: BACKUP_VERSION,
    vault,
  };
  return JSON.stringify(envelope, null, 2);
}

/**
 * Pure: parse + validate a backup JSON string into a clean Vault.
 * Throws a friendly Error on anything that isn't a recoverable Context Vault
 * backup. Gently repairs safe-to-fix issues (unknown styles, malformed people).
 * Never returns a partially-invalid object.
 */
export function parseBackup(json: string): Vault {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("That doesn't look like a Context Vault backup (not valid JSON).");
  }

  if (!isRecord(data)) {
    throw new Error("That doesn't look like a Context Vault backup.");
  }

  if (data.app !== APP_TAG) {
    throw new Error("That doesn't look like a Context Vault backup (wrong app tag).");
  }

  const raw = data.vault;
  if (!isRecord(raw)) {
    throw new Error("That backup is missing its vault data.");
  }

  // Required string fields.
  const name = requireString(raw, 'name');
  const doing = requireString(raw, 'doing');
  const workingOn = requireString(raw, 'workingOn');

  // Required: updatedAt must be a number.
  if (typeof raw.updatedAt !== 'number' || Number.isNaN(raw.updatedAt)) {
    throw new Error('That backup is missing a valid timestamp.');
  }

  // Required: people must be an array. Repair by dropping malformed entries.
  if (!Array.isArray(raw.people)) {
    throw new Error('That backup has an invalid "people" list.');
  }
  const people: Person[] = raw.people
    .filter(
      (p): p is Record<string, unknown> =>
        isRecord(p) && typeof p.name === 'string' && typeof p.who === 'string',
    )
    .map((p) => ({ name: (p.name as string).trim(), who: (p.who as string).trim() }));

  // Required: styles must be an array. Repair by dropping unknown codes.
  if (!Array.isArray(raw.styles)) {
    throw new Error('That backup has an invalid "styles" list.');
  }
  const styles: CommStyle[] = raw.styles.filter(
    (s): s is CommStyle => typeof s === 'string' && (VALID_STYLES as readonly string[]).includes(s),
  );

  const vault: Vault = {
    name,
    doing,
    people,
    workingOn,
    styles,
    goals: optionalString(raw, 'goals'),
    rightNow: optionalString(raw, 'rightNow'),
    boundaries: optionalString(raw, 'boundaries'),
    values: optionalString(raw, 'values'),
    updatedAt: raw.updatedAt,
  };

  return vault;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function requireString(raw: Record<string, unknown>, key: string): string {
  const v = raw[key];
  if (typeof v !== 'string') {
    throw new Error(`That backup is missing a valid "${key}".`);
  }
  return v.trim();
}

function optionalString(raw: Record<string, unknown>, key: string): string | undefined {
  const v = raw[key];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'string') return undefined;
  return v.trim();
}
