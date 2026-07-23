import { useEffect, useState } from 'react';
import type { BlockOptions, Pack, Vault } from './vault/types';
import type { OnboardingDraft } from './vault/types';
import {
  clearVault, loadVault, saveVault,
  saveDraft, loadDraft, clearDraft,
} from './vault/store';
import {
  buildInitialVault, applyDraftToVault, markReviewed, createPack, clonePack,
} from './vault/packs';
import { Onboarding } from './onboarding/Onboarding';
import { Landing } from './landing/Landing';
import { BlockScreen } from './block/BlockScreen';
import { About } from './pages/About';
import { InstallGuide } from './block/InstallGuide';
import { VaultReview } from './vault/VaultReview';
import { IdeasSection } from './ideas/IdeasSection';
import { generateContextBlock } from './vault/generateContextBlock';
import { downloadVaultMarkdown } from './vault/downloadVault';
import { downloadBackup, readBackupFile } from './vault/backupIo';
import { describeLastUpdated, isStale } from './vault/staleness';

type Screen = 'loading' | 'landing' | 'onboarding' | 'edit' | 'block' | 'about';

// Impure shell helpers. crypto.randomUUID is available in browsers and Node 20;
// fall back defensively in case a runtime lacks it.
function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random()}`;
}

function activePackOf(vault: Vault): Pack {
  return vault.packs.find((p) => p.id === vault.activePackId) ?? vault.packs[0];
}

// Project the vault into the flat draft shape onboarding edits: identity fields
// plus the active pack's situational fields.
function vaultToDraft(vault: Vault): OnboardingDraft {
  const pack = activePackOf(vault);
  const { identity } = vault;
  return {
    name: identity.name,
    doing: identity.doing,
    styles: identity.styles,
    boundaries: identity.boundaries,
    values: identity.values,
    people: pack.people,
    workingOn: pack.workingOn,
    goals: pack.goals,
    rightNow: pack.rightNow,
  };
}

function AboutLink({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded text-sm font-medium text-slate-400 underline underline-offset-2 transition hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
    >
      About &amp; Privacy
    </button>
  );
}

function BlockView({
  vault,
  onStartOver,
  onEdit,
  onRestore,
  onAbout,
  onSwitchPack,
  onMarkReviewed,
  onToggleInclude,
  onCreatePack,
  onClonePack,
  onRenamePack,
  onDeletePack,
}: {
  vault: Vault;
  onStartOver: () => void;
  onEdit: (section?: string) => void;
  onRestore: (vault: Vault) => void;
  onAbout: () => void;
  onSwitchPack: (id: string) => void;
  onMarkReviewed: (id: string) => void;
  onToggleInclude: (id: string, key: 'name' | 'doing' | 'howToHelp') => void;
  onCreatePack: (label: string) => void;
  onClonePack: (id: string) => void;
  onRenamePack: (id: string, label: string) => void;
  onDeletePack: (id: string) => void;
}) {
  const [options, setOptions] = useState<BlockOptions>({
    voice: 'first-person',
    length: 'standard',
  });
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  async function handleRestoreFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow re-selecting the same file
    if (!file) return;
    try {
      const restored = await readBackupFile(file);
      setRestoreError(null);
      onRestore(restored);
    } catch (err) {
      setRestoreError(
        err instanceof Error
          ? err.message
          : "That doesn't look like a MeOS backup.",
      );
    }
  }

  const activePack = activePackOf(vault);
  const blockText = generateContextBlock(vault.identity, activePack, options);

  // Impure shell: Date.now() is allowed here, not in the pure helpers.
  // Freshness is driven by the active pack's reviewedAt.
  const now = Date.now();
  const lastUpdated = describeLastUpdated(activePack.reviewedAt, now);
  const needsRefresh = isStale(activePack.reviewedAt, now);

  const headerBtn =
    'min-h-11 rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 px-4 pt-8 sm:px-6">
        <h1 className="text-lg font-semibold">MeOS</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit()}
            className={headerBtn}
          >
            Edit or add answers
          </button>
          <button
            type="button"
            onClick={() => downloadVaultMarkdown(vault)}
            className={headerBtn}
          >
            Download as text
          </button>
          <button
            type="button"
            onClick={() => setConfirmingReset(true)}
            className={headerBtn}
          >
            Start over
          </button>
        </div>
      </header>

      {confirmingReset && (
        <div
          role="alertdialog"
          aria-label="Confirm start over"
          className="mx-auto mt-4 w-full max-w-2xl px-4 sm:px-6"
        >
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
            <p className="text-sm font-medium text-rose-800">
              Delete all your answers from this device? This can't be undone —
              consider backing up first.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartOver}
                className="inline-flex min-h-11 items-center rounded-full bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
              >
                Yes, delete everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="inline-flex min-h-11 items-center rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                Keep my answers
              </button>
            </div>
          </div>
        </div>
      )}

      <main>
        {needsRefresh && (
          <div className="mx-auto mt-6 w-full max-w-2xl px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
              <p className="text-sm text-indigo-900">
                It's been a while — you last updated your answers {lastUpdated}.
                A quick refresh keeps your AI in step with your life.
              </p>
              <button
                type="button"
                onClick={() => onEdit('rightNow')}
                className="inline-flex min-h-11 items-center rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                Give it a quick refresh
              </button>
            </div>
          </div>
        )}

        <VaultReview
          vault={vault}
          onEdit={onEdit}
          onCreatePack={onCreatePack}
          onClonePack={onClonePack}
          onRenamePack={onRenamePack}
          onDeletePack={onDeletePack}
          onSwitchPack={onSwitchPack}
          embedded
        />

        <BlockScreen
          identity={vault.identity}
          pack={activePack}
          packs={vault.packs}
          now={now}
          options={options}
          onOptionsChange={setOptions}
          onSwitchPack={onSwitchPack}
          onMarkReviewed={onMarkReviewed}
          onToggleInclude={onToggleInclude}
          embedded
        />

        <div className="mx-auto w-full max-w-2xl px-4 sm:px-6">
          <InstallGuide blockText={blockText} />
        </div>

        <IdeasSection vault={vault} />

        <section className="mx-auto w-full max-w-2xl px-4 pb-16 pt-8 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900">Your data</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your answers live only on this device. Back them up so you don't
            lose them. Last updated {lastUpdated}.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => downloadBackup(vault)}
              className="inline-flex min-h-11 items-center rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Back up
            </button>
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-within:outline-none focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-2">
              Restore from backup
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleRestoreFile}
                aria-label="Restore your answers from a backup file"
                className="sr-only"
              />
            </label>
          </div>
          {restoreError && (
            <p className="mt-3 text-sm text-rose-600">{restoreError}</p>
          )}
        </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-2xl justify-center px-4 pb-12">
        <AboutLink onClick={onAbout} />
      </footer>
    </div>
  );
}

function App() {
  const [screen, setScreen] = useState<Screen>('loading');
  const [beforeAbout, setBeforeAbout] = useState<Screen>('landing');
  const [vault, setVault] = useState<Vault | null>(null);
  const [draft, setDraft] = useState<OnboardingDraft | null>(null);
  const [editSection, setEditSection] = useState<string | undefined>(undefined);

  function openAbout(from: Screen) {
    setBeforeAbout(from);
    setScreen('about');
  }

  // Ask the browser not to evict IndexedDB under storage pressure (best-effort;
  // Safari purges unprotected site data after 7 days of inactivity).
  useEffect(() => {
    void navigator.storage?.persist?.();
  }, []);

  useEffect(() => {
    let active = true;
    loadVault(Date.now(), newId()).then(async (saved) => {
      if (saved) {
        if (!active) return;
        setVault(saved);
        setScreen('block');
        return;
      }
      // No vault: resume an in-progress onboarding draft if one exists.
      const savedDraft = await loadDraft();
      if (!active) return;
      if (savedDraft) {
        setDraft(savedDraft);
        setScreen('onboarding');
      } else {
        setScreen('landing');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Impure shell: Date.now() / newId() live here, not in pure modules.
  // New onboarding (no vault yet) builds a fresh vault; editing merges the draft
  // into identity + the active pack without disturbing any other packs.
  async function handleComplete(draft: OnboardingDraft) {
    const now = Date.now();
    const full: Vault = vault
      ? applyDraftToVault(vault, draft, now)
      : buildInitialVault(draft, now, newId());
    await saveVault(full);
    await clearDraft();
    setDraft(null);
    setVault(full);
    setScreen('block');
  }

  async function handleRestore(restored: Vault) {
    await saveVault(restored);
    await clearDraft();
    setDraft(null);
    setVault(restored);
    setScreen('block');
  }

  // Persist a new vault and reflect it in state (mirror of the save/setVault
  // pattern used above). Used by the pack switcher / freshness / sensitivity
  // handlers, which each build a fresh vault immutably.
  async function persist(next: Vault) {
    await saveVault(next);
    setVault(next);
  }

  // Switching packs is not editing — leave every pack's timestamps alone. Bump
  // the vault-level updatedAt so the active choice survives reload.
  function handleSwitchPack(id: string) {
    if (!vault) return;
    void persist({ ...vault, activePackId: id, updatedAt: Date.now() });
  }

  // Explicit "mark reviewed": bump only that pack's reviewedAt.
  function handleMarkReviewed(id: string) {
    if (!vault) return;
    const now = Date.now();
    const packs = vault.packs.map((p) => (p.id === id ? markReviewed(p, now) : p));
    void persist({ ...vault, packs, updatedAt: now });
  }

  // Toggling a sensitivity flag is a config edit (bump updatedAt) but NOT a
  // review of your life (leave reviewedAt untouched).
  function handleToggleInclude(id: string, key: 'name' | 'doing' | 'howToHelp') {
    if (!vault) return;
    const now = Date.now();
    const packs = vault.packs.map((p) =>
      p.id === id
        ? { ...p, include: { ...p.include, [key]: !p.include[key] }, updatedAt: now }
        : p,
    );
    void persist({ ...vault, packs, updatedAt: now });
  }

  // Pack manager. Create/clone switch to the new pack; delete reassigns the
  // active pack if needed and is a hard no-op on the last remaining pack. Ids
  // via newId(), timestamps via Date.now() — kept here in the impure shell.
  function handleCreatePack(label: string) {
    if (!vault) return;
    const now = Date.now();
    const p = createPack(label.trim() || 'New pack', now, newId());
    void persist({
      ...vault,
      packs: [...vault.packs, p],
      activePackId: p.id,
      updatedAt: now,
    });
  }

  function handleClonePack(srcId: string) {
    if (!vault) return;
    const src = vault.packs.find((p) => p.id === srcId);
    if (!src) return;
    const now = Date.now();
    const p = clonePack(src, `${src.label} copy`, now, newId());
    void persist({
      ...vault,
      packs: [...vault.packs, p],
      activePackId: p.id,
      updatedAt: now,
    });
  }

  function handleRenamePack(id: string, label: string) {
    if (!vault) return;
    const trimmed = label.trim();
    if (!trimmed) return;
    const packs = vault.packs.map((p) =>
      p.id === id ? { ...p, label: trimmed } : p,
    );
    void persist({ ...vault, packs, updatedAt: Date.now() });
  }

  function handleDeletePack(id: string) {
    if (!vault) return;
    if (vault.packs.length <= 1) return; // never delete the last pack
    const packs = vault.packs.filter((p) => p.id !== id);
    const activePackId =
      vault.activePackId === id ? packs[0].id : vault.activePackId;
    void persist({ ...vault, packs, activePackId, updatedAt: Date.now() });
  }

  async function handleStartOver() {
    await clearVault();
    await clearDraft();
    setVault(null);
    setDraft(null);
    setScreen('landing');
  }

  if (screen === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        <p>Loading…</p>
      </main>
    );
  }

  if (screen === 'onboarding') {
    return (
      <>
        {draft && (
          <p className="fixed inset-x-0 top-0 z-10 bg-slate-50 py-2 text-center text-sm text-slate-500">
            Welcome back — we saved your progress.
          </p>
        )}
        <Onboarding
          onComplete={handleComplete}
          initial={draft ?? undefined}
          onDraftChange={(d) => {
            void saveDraft(d);
          }}
        />
      </>
    );
  }

  if (screen === 'edit' && vault) {
    return (
      <Onboarding
        initial={vaultToDraft(vault)}
        onComplete={handleComplete}
        startSection={editSection}
        onCancel={() => setScreen('block')}
      />
    );
  }

  if (screen === 'about') {
    return <About onBack={() => setScreen(beforeAbout)} />;
  }

  if (screen === 'block' && vault) {
    return (
      <BlockView
        vault={vault}
        onStartOver={handleStartOver}
        onEdit={(section) => {
          setEditSection(section);
          setScreen('edit');
        }}
        onRestore={handleRestore}
        onAbout={() => openAbout('block')}
        onSwitchPack={handleSwitchPack}
        onMarkReviewed={handleMarkReviewed}
        onToggleInclude={handleToggleInclude}
        onCreatePack={handleCreatePack}
        onClonePack={handleClonePack}
        onRenamePack={handleRenamePack}
        onDeletePack={handleDeletePack}
      />
    );
  }

  return (
    <div className="relative">
      <Landing onGetStarted={() => setScreen('onboarding')} />
      <footer className="flex justify-center bg-slate-50 pb-10">
        <AboutLink onClick={() => openAbout('landing')} />
      </footer>
    </div>
  );
}

export default App;
