import type { CommStyle, Vault } from './types';

interface VaultReviewProps {
  vault: Vault;
  onEdit: (section: string) => void;
  // When composed inside another page (BlockView), drop the full-viewport
  // wrapper/centering and demote the heading so the page reads as one flow.
  embedded?: boolean;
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
  headingLevel?: 'h2' | 'h3';
  children: React.ReactNode;
}

function Card({ section, title, onEdit, headingLevel = 'h2', children }: CardProps) {
  const Heading = headingLevel;
  return (
    <section
      aria-label={title}
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-3 flex items-center justify-between">
        <Heading className="text-lg font-semibold text-slate-900">{title}</Heading>
        <button
          type="button"
          onClick={() => onEdit(section)}
          className="rounded-full px-4 py-1.5 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          Edit
        </button>
      </div>
      <div className="text-base leading-relaxed text-slate-600">{children}</div>
    </section>
  );
}

export function VaultReview({ vault, onEdit, embedded = false }: VaultReviewProps) {
  const cardHeading = embedded ? 'h3' : 'h2';
  const Wrapper = embedded ? 'section' : 'main';
  const wrapperClass = embedded
    ? 'flex justify-center px-4 pt-8 text-slate-900 sm:px-6'
    : 'flex min-h-screen justify-center bg-slate-50 px-4 py-12 text-slate-900 sm:px-6';
  const Heading = embedded ? 'h2' : 'h1';
  return (
    <Wrapper className={wrapperClass}>
      <div className="w-full max-w-xl">
        <Heading className="mb-8 text-2xl font-semibold leading-snug text-slate-900 sm:text-3xl">
          Here's what I know about you so far
        </Heading>

        <div className="flex flex-col gap-4">
          {(vault.name.trim() || vault.doing.trim()) && (
            <Card section="me" title="Me" onEdit={onEdit} headingLevel={cardHeading}>
              {vault.name.trim() && (
                <p className="font-medium text-slate-900">{vault.name}</p>
              )}
              {vault.doing.trim() && <p>{vault.doing}</p>}
            </Card>
          )}

          {vault.people.length > 0 && (
            <Card section="people" title="My people" onEdit={onEdit} headingLevel={cardHeading}>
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
              headingLevel={cardHeading}
            >
              {vault.workingOn.trim() && <p>{vault.workingOn}</p>}
              {vault.goals?.trim() && (
                <p className="mt-2">{vault.goals}</p>
              )}
            </Card>
          )}

          {vault.rightNow?.trim() && (
            <Card section="rightNow" title="Right now" onEdit={onEdit} headingLevel={cardHeading}>
              <p>{vault.rightNow}</p>
            </Card>
          )}

          {vault.styles.length > 0 && (
            <Card section="style" title="My style" onEdit={onEdit} headingLevel={cardHeading}>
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
            <Card section="boundaries" title="My boundaries" onEdit={onEdit} headingLevel={cardHeading}>
              <p>{vault.boundaries}</p>
            </Card>
          )}

          {vault.values?.trim() && (
            <Card section="values" title="What matters to me" onEdit={onEdit} headingLevel={cardHeading}>
              <p>{vault.values}</p>
            </Card>
          )}
        </div>
      </div>
    </Wrapper>
  );
}
