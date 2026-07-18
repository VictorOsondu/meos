import type { CommStyle, Vault } from './types';

interface VaultReviewProps {
  vault: Vault;
  onEdit: (section: string) => void;
}

const styleLabels: Record<CommStyle, string> = {
  'short-direct': 'Short & direct',
  'warm-encouraging': 'Warm & encouraging',
  'detailed-thorough': 'Detailed & thorough',
  casual: 'Casual',
  'no-fluff': 'No fluff',
  'explain-simply': 'Explain simply',
};

interface CardProps {
  section: string;
  title: string;
  onEdit: (section: string) => void;
  children: React.ReactNode;
}

function Card({ section, title, onEdit, children }: CardProps) {
  return (
    <section
      aria-label={title}
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <button
          type="button"
          onClick={() => onEdit(section)}
          className="rounded-full px-4 py-1.5 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50"
        >
          Edit
        </button>
      </div>
      <div className="text-base leading-relaxed text-slate-600">{children}</div>
    </section>
  );
}

export function VaultReview({ vault, onEdit }: VaultReviewProps) {
  return (
    <main className="flex min-h-screen justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <div className="w-full max-w-xl">
        <h1 className="mb-8 text-2xl font-semibold leading-snug text-slate-900 sm:text-3xl">
          Here's what I know about you so far
        </h1>

        <div className="flex flex-col gap-4">
          {(vault.name.trim() || vault.doing.trim()) && (
            <Card section="me" title="Me" onEdit={onEdit}>
              {vault.name.trim() && (
                <p className="font-medium text-slate-900">{vault.name}</p>
              )}
              {vault.doing.trim() && <p>{vault.doing}</p>}
            </Card>
          )}

          {vault.people.length > 0 && (
            <Card section="people" title="My people" onEdit={onEdit}>
              <ul className="flex flex-col gap-1">
                {vault.people.map((p, i) => (
                  <li key={`${p.name}-${i}`}>
                    <span className="font-medium text-slate-900">{p.name}</span>
                    {p.who && <span> — {p.who}</span>}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {(vault.workingOn.trim() || vault.goals?.trim()) && (
            <Card
              section="workingOn"
              title="What I'm working toward"
              onEdit={onEdit}
            >
              {vault.workingOn.trim() && <p>{vault.workingOn}</p>}
              {vault.goals?.trim() && (
                <p className="mt-2">{vault.goals}</p>
              )}
            </Card>
          )}

          {vault.rightNow?.trim() && (
            <Card section="rightNow" title="Right now" onEdit={onEdit}>
              <p>{vault.rightNow}</p>
            </Card>
          )}

          {vault.styles.length > 0 && (
            <Card section="style" title="My style" onEdit={onEdit}>
              <ul className="flex flex-wrap gap-2">
                {vault.styles.map((s) => (
                  <li
                    key={s}
                    className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700"
                  >
                    {styleLabels[s]}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {vault.boundaries?.trim() && (
            <Card section="boundaries" title="My boundaries" onEdit={onEdit}>
              <p>{vault.boundaries}</p>
            </Card>
          )}

          {vault.values?.trim() && (
            <Card section="values" title="What matters to me" onEdit={onEdit}>
              <p>{vault.values}</p>
            </Card>
          )}
        </div>
      </div>
    </main>
  );
}
