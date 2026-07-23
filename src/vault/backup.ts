import type { CommStyle, Identity, IdentityInclude, Pack, Person, Vault } from './types';
import { DEFAULT_INCLUDE } from './packs';

const APP_TAG = 'meos';
const BACKUP_VERSION = 2;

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
 * Pure: parse + validate a backup JSON string into a clean, new-shape Vault.
 *
 * Never trusts arbitrary JSON: every object in the result is a fresh literal
 * built from a whitelist of known keys, so a malicious `__proto__`/`constructor`
 * key can never pollute Object.prototype nor leak into the result.
 *
 * Gently repairs safe-to-fix issues (unknown styles, malformed people, garbled
 * include, missing pack timestamps). Throws a friendly Error otherwise.
 *
 * A legacy v1 (flat) backup is migrated into the new identity+packs shape; the
 * minted pack uses `newPackId`. Pure — no Date.now/Math.random.
 */
export function parseBackup(json: string, newPackId = 'restored-pack'): Vault {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("That doesn't look like a MeOS backup (not valid JSON).");
  }

  if (!isRecord(data)) {
    throw new Error("That doesn't look like a MeOS backup.");
  }

  if (data.app !== APP_TAG) {
    throw new Error("That doesn't look like a MeOS backup (wrong app tag).");
  }

  const raw = data.vault;
  if (!isRecord(raw)) {
    throw new Error("That backup is missing its vault data.");
  }

  // Branch on shape: legacy v1 (flat) vs. new v2 (identity + packs).
  // Legacy = explicit version 1, OR no version field AND no packs array.
  // A version present and !== 1 goes the v2 path, which validates the packs
  // array and throws a friendly "invalid packs list" error if it's missing.
  const isLegacy =
    data.version === 1 || (data.version === undefined && !Array.isArray(raw.packs));
  if (isLegacy) {
    return migrateLegacyBackup(raw, newPackId);
  }

  return parseV2Backup(raw);
}

/**
 * Legacy v1 flat vault -> new shape. Validates/repairs the old flat fields
 * exactly as v1 did, then assembles identity + one 'Everyday' pack.
 */
function migrateLegacyBackup(raw: Record<string, unknown>, newPackId: string): Vault {
  const name = requireString(raw, 'name');
  const doing = requireString(raw, 'doing');
  const workingOn = requireString(raw, 'workingOn');

  if (typeof raw.updatedAt !== 'number' || !Number.isFinite(raw.updatedAt) || raw.updatedAt < 0) {
    throw new Error('That backup is missing a valid timestamp.');
  }
  const stamp = raw.updatedAt;

  if (!Array.isArray(raw.people)) {
    throw new Error('That backup has an invalid "people" list.');
  }
  const people = repairPeople(raw.people);

  if (!Array.isArray(raw.styles)) {
    throw new Error('That backup has an invalid "styles" list.');
  }
  const styles = repairStyles(raw.styles);

  const identity: Identity = {
    name,
    doing,
    styles,
    boundaries: optionalString(raw, 'boundaries'),
    values: optionalString(raw, 'values'),
  };

  const pack: Pack = {
    id: newPackId,
    label: 'Everyday',
    people,
    workingOn,
    goals: optionalString(raw, 'goals'),
    rightNow: optionalString(raw, 'rightNow'),
    include: { ...DEFAULT_INCLUDE },
    updatedAt: stamp,
    reviewedAt: stamp,
  };

  return { identity, packs: [pack], activePackId: newPackId, updatedAt: stamp };
}

/**
 * New v2 shape -> clean, whitelist-rebuilt Vault.
 */
function parseV2Backup(raw: Record<string, unknown>): Vault {
  // Vault-level timestamp is required and reused as a fallback for packs.
  if (typeof raw.updatedAt !== 'number' || !Number.isFinite(raw.updatedAt) || raw.updatedAt < 0) {
    throw new Error('That backup is missing a valid timestamp.');
  }
  const vaultStamp = raw.updatedAt;

  // Identity: fresh literal, whitelisted keys only.
  const rawIdentity = isRecord(raw.identity) ? raw.identity : {};
  const identity: Identity = {
    name: requireString(rawIdentity, 'name'),
    doing: requireString(rawIdentity, 'doing'),
    styles: Array.isArray(rawIdentity.styles) ? repairStyles(rawIdentity.styles) : [],
    boundaries: optionalString(rawIdentity, 'boundaries'),
    values: optionalString(rawIdentity, 'values'),
  };

  // packs must be an array (guaranteed by the branch, but re-check defensively).
  if (!Array.isArray(raw.packs)) {
    throw new Error('That backup has an invalid "packs" list.');
  }
  const packs: Pack[] = raw.packs
    .map((p) => rebuildPack(p, vaultStamp))
    .filter((p): p is Pack => p !== null);

  if (packs.length === 0) {
    throw new Error('That backup has no usable packs.');
  }

  // activePackId: require a string; fall back to first pack if it matches nothing.
  const requestedActive = requireString(raw, 'activePackId');
  const activePackId = packs.some((p) => p.id === requestedActive)
    ? requestedActive
    : packs[0].id;

  return { identity, packs, activePackId, updatedAt: vaultStamp };
}

/**
 * Rebuild a single pack as a fresh literal from whitelisted keys only.
 * Returns null (dropped) if it can't yield a valid id + label.
 */
function rebuildPack(raw: unknown, fallbackStamp: number): Pack | null {
  if (!isRecord(raw)) return null;

  const id = optionalString(raw, 'id');
  const label = optionalString(raw, 'label');
  if (!id || !label) return null;

  const people = Array.isArray(raw.people) ? repairPeople(raw.people) : [];

  const rawInclude = isRecord(raw.include) ? raw.include : {};
  // Default a missing/garbled include to all-true so omitted context is never
  // silently hidden; only an explicit `false` disables a section.
  const include: IdentityInclude = {
    name: rawInclude.name !== false,
    doing: rawInclude.doing !== false,
    howToHelp: rawInclude.howToHelp !== false,
  };

  return {
    id,
    label,
    people,
    workingOn: optionalString(raw, 'workingOn') ?? '',
    goals: optionalString(raw, 'goals'),
    rightNow: optionalString(raw, 'rightNow'),
    include,
    updatedAt: numberOr(raw.updatedAt, fallbackStamp),
    reviewedAt: numberOr(raw.reviewedAt, fallbackStamp),
  };
}

function repairPeople(list: unknown[]): Person[] {
  return list
    .filter(
      (p): p is Record<string, unknown> =>
        isRecord(p) && typeof p.name === 'string' && typeof p.who === 'string',
    )
    .map((p) => ({ name: (p.name as string).trim(), who: (p.who as string).trim() }));
}

function repairStyles(list: unknown[]): CommStyle[] {
  return list.filter(
    (s): s is CommStyle => typeof s === 'string' && (VALID_STYLES as readonly string[]).includes(s),
  );
}

function numberOr(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;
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
