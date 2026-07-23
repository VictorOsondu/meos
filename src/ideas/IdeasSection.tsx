import { useState } from 'react';
import type { Vault } from '../vault/types';
import { copyToClipboard } from '../block/copyToClipboard';
import { generatePromptStarters } from './promptStarters';

interface IdeasSectionProps {
  vault: Vault;
}

type CopyState = 'idle' | 'copied' | 'failed';

export function IdeasSection({ vault }: IdeasSectionProps) {
  const activePack =
    vault.packs.find((p) => p.id === vault.activePackId) ?? vault.packs[0];
  const starters = activePack
    ? generatePromptStarters(vault.identity, activePack)
    : [];
  // Per-item transient copy state, keyed by index.
  const [copyStates, setCopyStates] = useState<Record<number, CopyState>>({});

  if (starters.length === 0) return null;

  async function copy(index: number, text: string) {
    const ok = await copyToClipboard(text);
    setCopyStates((prev) => ({ ...prev, [index]: ok ? 'copied' : 'failed' }));
    if (ok) {
      setTimeout(() => {
        setCopyStates((prev) => ({ ...prev, [index]: 'idle' }));
      }, 2000);
    }
  }

  return (
    <section className="mx-auto w-full max-w-2xl px-4 pt-8 sm:px-6">
      <h2 className="text-xl font-semibold leading-snug text-slate-900">
        Ideas to try
      </h2>
      <p className="mt-2 text-base text-slate-500">
        Now that your AI knows you, here are a few things to ask it this week.
      </p>

      <ul className="mt-6 flex flex-col gap-3">
        {starters.map((text, i) => {
          const state = copyStates[i] ?? 'idle';
          return (
            <li
              key={i}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-base leading-relaxed text-slate-700">{text}</p>
              <div className="flex flex-none items-center gap-3">
                {state === 'copied' && (
                  <span
                    role="status"
                    className="text-sm font-medium text-indigo-600"
                  >
                    Copied!
                  </span>
                )}
                {state === 'failed' && (
                  <span
                    role="status"
                    className="text-sm font-medium text-slate-600"
                  >
                    Select and copy it manually.
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => copy(i, text)}
                  className="inline-flex min-h-11 items-center rounded-full border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  Copy
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
