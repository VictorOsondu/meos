interface AboutProps {
  onBack: () => void;
}

export function About({ onBack }: AboutProps) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto w-full max-w-xl px-4 py-16 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className="mb-10 min-h-11 rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          Back
        </button>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          About &amp; Privacy
        </h1>

        <section className="mt-10 space-y-3 leading-relaxed text-slate-600">
          <h2 className="text-lg font-semibold text-slate-900">What this is</h2>
          <p>
            Context Vault helps you build a personal profile of your life and
            goals, then turns it into a &ldquo;Context Block&rdquo; you paste
            into ChatGPT, Claude, Gemini, or any AI — so it understands you.
            It&apos;s free.
          </p>
        </section>

        <section className="mt-10 rounded-2xl border border-indigo-100 bg-indigo-50 p-6">
          <h2 className="text-lg font-semibold text-indigo-900">Your privacy</h2>
          <div className="mt-3 space-y-3 leading-relaxed text-indigo-900">
            <p>
              Your vault lives only on this device, in your browser. It is
              never sent to any server.
            </p>
            <p>No account. No sign-up. No tracking or analytics.</p>
            <p>
              You can export or delete your data anytime. When you paste your
              Context Block into an AI, that text goes to whichever AI you chose
              — that part is up to you.
            </p>
          </div>
        </section>

        <section className="mt-10 space-y-3 leading-relaxed text-slate-600">
          <h2 className="text-lg font-semibold text-slate-900">
            Back up your data
          </h2>
          <p>
            Because everything is kept locally in your browser, use the Back
            up button to save a copy you can keep safe. If you clear your
            browser data, your vault is erased for good.
          </p>
        </section>

        <section className="mt-10 leading-relaxed text-slate-500">
          <p className="text-sm">
            Inspired by the open-source{' '}
            <a
              href="https://github.com/danielmiessler/LifeOS"
              target="_blank"
              rel="noreferrer"
              className="rounded font-medium text-indigo-600 underline underline-offset-2 transition hover:text-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              LifeOS project
            </a>{' '}
            by Daniel Miessler.
          </p>
        </section>
      </div>
    </main>
  );
}
