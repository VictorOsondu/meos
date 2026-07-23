import { useRef, useState } from 'react';
import type { BlockOptions, Identity, Pack } from '../vault/types';
import { generateContextBlock } from '../vault/generateContextBlock';
import { copyToClipboard } from './copyToClipboard';

interface BlockScreenProps {
  identity: Identity;
  pack: Pack;
  options: BlockOptions;
  onOptionsChange: (options: BlockOptions) => void;
  // When composed inside another page (BlockView), drop the full-viewport
  // wrapper/centering and demote the heading so the page reads as one flow.
  embedded?: boolean;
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

// Warn shy of ChatGPT's 1500-char custom-instructions cap so the user hears
// about it before they're already over.
const LONG_THRESHOLD = 1400;

function navigatorCopyKey(): string {
  const platform =
    typeof navigator !== 'undefined'
      ? navigator.platform || navigator.userAgent
      : '';
  return /Mac|iPhone|iPad|iPod/i.test(platform) ? '⌘C' : 'Ctrl+C';
}

export function BlockScreen({
  identity,
  pack,
  options,
  onOptionsChange,
  embedded = false,
}: BlockScreenProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const text = generateContextBlock(identity, pack, options);
  const count = text.length;

  async function copy() {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      // Couldn't copy for them — select the text so they can copy it manually.
      setCopied(false);
      setCopyFailed(true);
      textareaRef.current?.select();
    }
  }

  const pill =
    'inline-flex min-h-11 items-center rounded-full border px-5 py-2.5 text-sm font-medium transition shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2';
  const pillActive = 'border-indigo-500 bg-indigo-500 font-semibold text-white';
  const pillIdle = 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100';

  const Wrapper = embedded ? 'section' : 'main';
  const wrapperClass = embedded
    ? 'flex justify-center px-4 pt-8 text-slate-900 sm:px-6'
    : 'flex min-h-screen justify-center bg-slate-50 px-4 py-12 text-slate-900 sm:px-6';
  const Heading = embedded ? 'h2' : 'h1';

  return (
    <Wrapper className={wrapperClass}>
      <div className="w-full max-w-2xl">
        <Heading className="text-2xl font-semibold leading-snug text-slate-900 sm:text-3xl">
          Your Context Block
        </Heading>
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
            ref={textareaRef}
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
            {copyFailed && (
              <span
                role="status"
                className="text-sm font-medium text-slate-600"
              >
                Selected — press {navigatorCopyKey()} to copy.
              </span>
            )}
            <button
              type="button"
              onClick={copy}
              className="min-h-11 rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Copy
            </button>
          </div>
        </div>
      </div>
    </Wrapper>
  );
}
