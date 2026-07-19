import { useEffect, useState } from 'react';
import type { BlockOptions, Vault } from './vault/types';
import type { OnboardingDraft } from './vault/types';
import {
  clearVault, loadVault, saveVault,
  saveDraft, loadDraft, clearDraft,
} from './vault/store';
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
}: {
  vault: Vault;
  onStartOver: () => void;
  onEdit: (section?: string) => void;
  onRestore: (vault: Vault) => void;
  onAbout: () => void;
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

  const blockText = generateContextBlock(vault, options);

  // Impure shell: Date.now() is allowed here, not in the pure helpers.
  const now = Date.now();
  const lastUpdated = describeLastUpdated(vault.updatedAt, now);
  const needsRefresh = isStale(vault.updatedAt, now);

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

        <VaultReview vault={vault} onEdit={onEdit} embedded />

        <BlockScreen
          vault={vault}
          options={options}
          onOptionsChange={setOptions}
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
    loadVault().then(async (saved) => {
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

  // Impure shell: Date.now() lives here, not in pure modules.
  async function handleComplete(partial: Omit<Vault, 'updatedAt'>) {
    const full: Vault = { ...partial, updatedAt: Date.now() };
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
        initial={vault}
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
