import { useState } from 'react';
import { installGuides } from './installGuides';
import type { InstallGuide as Guide } from './installGuides';
import { copyToClipboard } from './copyToClipboard';

interface InstallGuideProps {
  blockText: string;
}

export function InstallGuide({ blockText }: InstallGuideProps) {
  const [selected, setSelected] = useState<Guide['id']>('chatgpt');
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const guide =
    installGuides.find((g) => g.id === selected) ?? installGuides[0];

  async function copy() {
    const ok = await copyToClipboard(blockText);
    if (ok) {
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setCopied(false);
      setCopyFailed(true);
    }
  }

  const pill =
    'inline-flex min-h-11 items-center rounded-full border px-5 py-2.5 text-sm font-medium transition shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2';
  const pillActive = 'border-indigo-500 bg-indigo-500 font-semibold text-white';
  const pillIdle = 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100';

  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold leading-snug text-slate-900">
        Set it up in your AI
      </h2>
      <p className="mt-2 text-base text-slate-500">
        Pick the AI you use — I'll show you how to make this stick.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        {installGuides.map((g) => {
          const active = g.id === selected;
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(g.id)}
              className={`${pill} ${active ? pillActive : pillIdle}`}
            >
              {g.name}
            </button>
          );
        })}
      </div>

      <ol className="mt-6 flex flex-col gap-4">
        {guide.steps.map((step, i) => (
          <li key={i} className="flex gap-3 text-base text-slate-700">
            <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-600">
              {i + 1}
            </span>
            <span className="leading-relaxed">{step}</span>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={copy}
          className="min-h-11 rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          Copy Context Block
        </button>
        {copied && (
          <span role="status" className="text-sm font-medium text-indigo-600">
            Copied!
          </span>
        )}
        {copyFailed && (
          <span role="status" className="text-sm font-medium text-slate-600">
            Copy it from the box above.
          </span>
        )}
      </div>
    </section>
  );
}
