import { useState } from 'react';
import type { BlockOptions, Vault } from '../vault/types';
import { generateContextBlock } from '../vault/generateContextBlock';

interface BlockScreenProps {
  vault: Vault;
  options: BlockOptions;
  onOptionsChange: (options: BlockOptions) => void;
}

const voiceOptions: { value: BlockOptions['voice']; label: string }[] = [
  { value: 'first-person', label: 'Written as me (I…)' },
  { value: 'third-person', label: 'Written about me (The user…)' },
];

const lengthOptions: { value: BlockOptions['length']; label: string }[] = [
  { value: 'compact', label: 'Compact' },
  { value: 'standard', label: 'Standard' },
  { value: 'detailed', label: 'Detailed' },
];

const LONG_THRESHOLD = 1500;

export function BlockScreen({
  vault,
  options,
  onOptionsChange,
}: BlockScreenProps) {
  const [copied, setCopied] = useState(false);

  const text = generateContextBlock(vault, options);
  const count = text.length;

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const pill =
    'rounded-full px-5 py-2.5 text-sm font-medium transition shadow-sm';
  const pillActive = 'bg-indigo-500 text-white';
  const pillIdle = 'bg-white text-slate-700 hover:bg-slate-100';

  return (
    <main className="flex min-h-screen justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <div className="w-full max-w-2xl">
        <h1 className="text-2xl font-semibold leading-snug text-slate-900 sm:text-3xl">
          Your Context Block
        </h1>
        <p className="mt-3 text-base text-slate-500">
          Copy this into your AI. It teaches it who you are.
        </p>

        {/* Controls */}
        <div className="mt-8 flex flex-col gap-6">
          <fieldset>
            <legend className="mb-3 text-sm font-medium text-slate-500">
              Voice
            </legend>
            <div className="flex flex-wrap gap-3">
              {voiceOptions.map((opt) => {
                const active = options.voice === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onOptionsChange({ ...options, voice: opt.value })
                    }
                    className={`${pill} ${active ? pillActive : pillIdle}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-sm font-medium text-slate-500">
              Length
            </legend>
            <div className="flex flex-wrap gap-3">
              {lengthOptions.map((opt) => {
                const active = options.length === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onOptionsChange({ ...options, length: opt.value })
                    }
                    className={`${pill} ${active ? pillActive : pillIdle}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* Block */}
        <div className="mt-8">
          <textarea
            aria-label="Context Block"
            readOnly
            value={text}
            rows={16}
            className="w-full resize-none rounded-3xl border border-slate-200 bg-white p-6 font-mono text-sm leading-relaxed text-slate-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
          />
        </div>

        {/* Footer */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            <span aria-live="polite">{count} characters</span>
            {count > LONG_THRESHOLD && (
              <span className="mt-1 block text-slate-400">
                Some tools limit custom instructions — if it's too long, try
                Compact.
              </span>
            )}
          </p>
          <div className="flex items-center gap-3">
            {copied && (
              <span
                role="status"
                className="text-sm font-medium text-indigo-600"
              >
                Copied!
              </span>
            )}
            <button
              type="button"
              onClick={copy}
              className="rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Copy
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
