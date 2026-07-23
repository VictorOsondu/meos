import { useState } from 'react';
import type { CommStyle, Pack, Vault } from './types';

interface VaultReviewProps {
  vault: Vault;
  onEdit: (section: string) => void;
  onCreatePack: (label: string) => void;
  onClonePack: (id: string) => void;
  onRenamePack: (id: string, label: string) => void;
  onDeletePack: (id: string) => void;
  onSwitchPack?: (id: string) => void;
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

interface PackRowProps {
  pack: Pack;
  isActive: boolean;
  canDelete: boolean;
  onClonePack: (id: string) => void;
  onRenamePack: (id: string, label: string) => void;
  onDeletePack: (id: string) => void;
  onSwitchPack?: (id: string) => void;
}

function PackRow({
  pack,
  isActive,
  canDelete,
  onClonePack,
  onRenamePack,
  onDeletePack,
  onSwitchPack,
}: PackRowProps) {
  const [name, setName] = useState(pack.label);

  function saveName() {
    const trimmed = name.trim();
    if (!trimmed || trimmed === pack.label) return;
    onRenamePack(pack.id, trimmed);
  }

  const btn =
    'min-h-9 rounded-full px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2';

  return (
    <li
      aria-label={pack.label}
      className="rounded-2xl border border-slate-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`rename-${pack.id}`}>
          Rename pack {pack.label}
        </label>
        <input
          id={`rename-${pack.id}`}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-w-0 flex-1 rounded-full border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        {isActive && (
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            Active
          </span>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={saveName}
          className={`${btn} text-indigo-600 hover:bg-indigo-50`}
        >
          Save name
        </button>
        {onSwitchPack && !isActive && (
          <button
            type="button"
            onClick={() => onSwitchPack(pack.id)}
            className={`${btn} text-slate-700 hover:bg-slate-100`}
          >
            Use
          </button>
        )}
        <button
          type="button"
          onClick={() => onClonePack(pack.id)}
          className={`${btn} text-slate-700 hover:bg-slate-100`}
        >
          Duplicate
        </button>
        <button
          type="button"
          onClick={() => onDeletePack(pack.id)}
          disabled={!canDelete}
          className={`${btn} text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent`}
        >
          Delete
        </button>
      </div>
    </li>
  );
}

interface PacksSectionProps {
  vault: Vault;
  headingLevel: 'h2' | 'h3';
  onCreatePack: (label: string) => void;
  onClonePack: (id: string) => void;
  onRenamePack: (id: string, label: string) => void;
  onDeletePack: (id: string) => void;
  onSwitchPack?: (id: string) => void;
}

function PacksSection({
  vault,
  headingLevel,
  onCreatePack,
  onClonePack,
  onRenamePack,
  onDeletePack,
  onSwitchPack,
}: PacksSectionProps) {
  const Heading = headingLevel;
  const [newLabel, setNewLabel] = useState('');
  const canDelete = vault.packs.length > 1;

  function create() {
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    onCreatePack(trimmed);
    setNewLabel('');
  }

  return (
    <section
      aria-label="Your packs"
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <Heading className="text-lg font-semibold text-slate-900">Your packs</Heading>
      <p className="mt-1 text-sm text-slate-500">
        Keep separate answer sets for different parts of your life.
      </p>

      <ul className="mt-4 flex flex-col gap-3">
        {vault.packs.map((pack) => (
          <PackRow
            key={pack.id}
            pack={pack}
            isActive={pack.id === vault.activePackId}
            canDelete={canDelete}
            onClonePack={onClonePack}
            onRenamePack={onRenamePack}
            onDeletePack={onDeletePack}
            onSwitchPack={onSwitchPack}
          />
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="new-pack-name">
          New pack name
        </label>
        <input
          id="new-pack-name"
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="New pack name"
          className="min-w-0 flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        <button
          type="button"
          onClick={create}
          className="min-h-11 rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          Add pack
        </button>
      </div>
    </section>
  );
}

export function VaultReview({
  vault,
  onEdit,
  onCreatePack,
  onClonePack,
  onRenamePack,
  onDeletePack,
  onSwitchPack,
  embedded = false,
}: VaultReviewProps) {
  const { identity } = vault;
  const pack =
    vault.packs.find((p) => p.id === vault.activePackId) ?? vault.packs[0];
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
          {(identity.name.trim() || identity.doing.trim()) && (
            <Card section="me" title="Me" onEdit={onEdit} headingLevel={cardHeading}>
              {identity.name.trim() && (
                <p className="font-medium text-slate-900">{identity.name}</p>
              )}
              {identity.doing.trim() && <p>{identity.doing}</p>}
            </Card>
          )}

          {pack.people.length > 0 && (
            <Card section="people" title="My people" onEdit={onEdit} headingLevel={cardHeading}>
              <ul className="flex flex-col gap-1">
                {pack.people.map((p, i) => (
                  <li key={`${p.name}-${i}`}>
                    <span className="font-medium text-slate-900">{p.name}</span>
                    {p.who && <span> — {p.who}</span>}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {(pack.workingOn.trim() || pack.goals?.trim()) && (
            <Card
              section="workingOn"
              title="What I'm working toward"
              onEdit={onEdit}
              headingLevel={cardHeading}
            >
              {pack.workingOn.trim() && <p>{pack.workingOn}</p>}
              {pack.goals?.trim() && (
                <p className="mt-2">{pack.goals}</p>
              )}
            </Card>
          )}

          {pack.rightNow?.trim() && (
            <Card section="rightNow" title="Right now" onEdit={onEdit} headingLevel={cardHeading}>
              <p>{pack.rightNow}</p>
            </Card>
          )}

          {identity.styles.length > 0 && (
            <Card section="style" title="My style" onEdit={onEdit} headingLevel={cardHeading}>
              <ul className="flex flex-wrap gap-2">
                {identity.styles.map((s) => (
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

          {identity.boundaries?.trim() && (
            <Card section="boundaries" title="My boundaries" onEdit={onEdit} headingLevel={cardHeading}>
              <p>{identity.boundaries}</p>
            </Card>
          )}

          {identity.values?.trim() && (
            <Card section="values" title="What matters to me" onEdit={onEdit} headingLevel={cardHeading}>
              <p>{identity.values}</p>
            </Card>
          )}

          <PacksSection
            vault={vault}
            headingLevel={cardHeading}
            onCreatePack={onCreatePack}
            onClonePack={onClonePack}
            onRenamePack={onRenamePack}
            onDeletePack={onDeletePack}
            onSwitchPack={onSwitchPack}
          />
        </div>
      </div>
    </Wrapper>
  );
}
