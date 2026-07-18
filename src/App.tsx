import { useEffect, useState } from 'react';
import type { Vault } from './vault/types';
import { clearVault, loadVault, saveVault } from './vault/store';
import { Onboarding } from './onboarding/Onboarding';
import { BlockScreen } from './block/BlockScreen';
import { InstallGuide } from './block/InstallGuide';
import { generateContextBlock } from './vault/generateContextBlock';
import { downloadVaultMarkdown } from './vault/downloadVault';

type Screen = 'loading' | 'landing' | 'onboarding' | 'block';

// Placeholder landing — replaced by a dedicated Landing component in the next task.
function Landing({ onStart }: { onStart: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-4 text-center text-slate-900">
      <h1 className="text-4xl font-bold sm:text-5xl">Context Vault</h1>
      <p className="max-w-md text-lg text-slate-600">
        Teach any AI who you are — once. Answer a few questions and get a
        context block you can paste anywhere.
      </p>
      <button
        type="button"
        onClick={onStart}
        className="rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700"
      >
        Get started
      </button>
    </main>
  );
}

function BlockView({
  vault,
  onStartOver,
  onEdit,
}: {
  vault: Vault;
  onStartOver: () => void;
  onEdit: () => void;
}) {
  const blockText = generateContextBlock(vault, {
    voice: 'first-person',
    length: 'standard',
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 pt-8">
        <span className="text-lg font-semibold">Context Vault</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Edit answers
          </button>
          <button
            type="button"
            onClick={() => downloadVaultMarkdown(vault)}
            className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Download my context
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Start over
          </button>
        </div>
      </header>

      <BlockScreen vault={vault} />

      <div className="mx-auto w-full max-w-2xl px-4 pb-16">
        <InstallGuide blockText={blockText} />
      </div>
    </div>
  );
}

function App() {
  const [screen, setScreen] = useState<Screen>('loading');
  const [vault, setVault] = useState<Vault | null>(null);

  useEffect(() => {
    let active = true;
    loadVault().then((saved) => {
      if (!active) return;
      if (saved) {
        setVault(saved);
        setScreen('block');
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
    setVault(full);
    setScreen('block');
  }

  async function handleStartOver() {
    await clearVault();
    setVault(null);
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
    return <Onboarding onComplete={handleComplete} />;
  }

  if (screen === 'block' && vault) {
    return (
      <BlockView
        vault={vault}
        onStartOver={handleStartOver}
        onEdit={() => setScreen('onboarding')}
      />
    );
  }

  return <Landing onStart={() => setScreen('onboarding')} />;
}

export default App;
