interface LandingProps {
  onGetStarted: () => void;
}

const steps = [
  { label: 'Talk', detail: 'Answer a few friendly questions.' },
  { label: 'Copy', detail: 'Get a personal profile to paste in.' },
  { label: 'Done', detail: 'Every answer fits your real life.' },
];

export function Landing({ onGetStarted }: LandingProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-10 bg-slate-50 px-4 py-16 text-center text-slate-900 sm:px-6">
      <div className="flex w-full max-w-2xl flex-col items-center gap-6">
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          Your AI finally gets you.
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-slate-600 sm:text-xl">
          Answer a few friendly questions. We turn them into a personal profile
          you paste into ChatGPT, Claude, or any AI — so every answer fits your
          real life.
        </p>

        <p className="rounded-full bg-indigo-50 px-5 py-2.5 text-base font-medium text-indigo-700">
          Lives on your device. We can&apos;t see it.
        </p>

        <button
          type="button"
          onClick={onGetStarted}
          className="mt-2 min-h-11 rounded-full bg-indigo-600 px-10 py-4 text-lg font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          Get started
        </button>
      </div>

      <ol className="flex max-w-xl flex-wrap items-start justify-center gap-x-10 gap-y-4 text-slate-500">
        {steps.map((step, i) => (
          <li key={step.label} className="flex flex-col items-center gap-1">
            <span className="text-sm font-semibold text-indigo-500">
              {i + 1}. {step.label}
            </span>
            <span className="max-w-[9rem] text-sm leading-snug">
              {step.detail}
            </span>
          </li>
        ))}
      </ol>
    </main>
  );
}
