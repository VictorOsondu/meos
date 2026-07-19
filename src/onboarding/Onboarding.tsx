import { useState } from 'react';
import type { CommStyle, OnboardingDraft, Person, Vault } from '../vault/types';
import { parseImportedText } from './importText';
import { questions, sessionLabels, styleOptions } from './questions';
import type { Question } from './questions';

interface OnboardingProps {
  onComplete: (vault: Omit<Vault, 'updatedAt'>) => void;
  initial?: Omit<Vault, 'updatedAt'>;
  // Called on each step advance with the answers collected so far, so the host
  // can persist an in-progress draft. Kept as DI so the component stays pure.
  onDraftChange?: (draft: OnboardingDraft) => void;
  // Edit mode: open directly at the question for a VaultReview section, and
  // offer Cancel / Save & close so edits aren't a full re-walk.
  startSection?: string;
  onCancel?: () => void;
}

const session1 = questions.filter((q) => q.session === 1);
const laterQuestions = questions.filter((q) => q.session !== 1);
// Full ordered walk once the user opts to keep going.
const fullQuestions = questions;

// After Session 1's last question we pause on a checkpoint screen (index === session1.length).
const CHECKPOINT_INDEX = session1.length;

// VaultReview section names → question ids.
const SECTION_TO_QUESTION: Record<string, Question['id']> = {
  me: 'name',
  people: 'people',
  workingOn: 'workingOn',
  rightNow: 'rightNow',
  style: 'styles',
  boundaries: 'boundaries',
  values: 'values',
};

// Steps after the checkpoint are offset by 1 for the checkpoint slot.
function stepForSection(section?: string): number {
  const id = section ? SECTION_TO_QUESTION[section] : undefined;
  const i = id ? fullQuestions.findIndex((q) => q.id === id) : -1;
  if (i === -1) return 0;
  return i < CHECKPOINT_INDEX ? i : i + 1;
}

export function Onboarding({
  onComplete,
  initial,
  onDraftChange,
  startSection,
  onCancel,
}: OnboardingProps) {
  const [step, setStep] = useState(() => stepForSection(startSection));

  const [name, setName] = useState(initial?.name ?? '');
  const [doing, setDoing] = useState(initial?.doing ?? '');
  const [people, setPeople] = useState<Person[]>(initial?.people ?? []);
  const [workingOn, setWorkingOn] = useState(initial?.workingOn ?? '');
  const [styles, setStyles] = useState<CommStyle[]>(initial?.styles ?? []);
  const [goals, setGoals] = useState(initial?.goals ?? '');
  const [rightNow, setRightNow] = useState(initial?.rightNow ?? '');
  const [boundaries, setBoundaries] = useState(initial?.boundaries ?? '');
  const [values, setValues] = useState(initial?.values ?? '');

  // Draft inputs for the people step.
  const [personName, setPersonName] = useState('');
  const [personWho, setPersonWho] = useState('');

  // Optional "import accelerant" panel, shown only on the first (name) step.
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  // null = untouched; 'filled' = pulled something; 'empty' = pulled nothing.
  const [importResult, setImportResult] = useState<null | 'filled' | 'empty'>(
    null,
  );

  function prefillFromImport() {
    const parsed = parseImportedText(importText);
    let got = false;
    if (parsed.name) {
      setName(parsed.name);
      got = true;
    }
    if (parsed.doing) {
      setDoing(parsed.doing);
      got = true;
    }
    if (got) {
      setImportOpen(false);
      setImportResult('filled');
    } else {
      setImportResult('empty');
    }
  }

  function cancelImport() {
    setImportOpen(false);
    setImportResult(null);
  }

  const atCheckpoint = step === CHECKPOINT_INDEX;

  // Before the checkpoint we walk session 1; after, we walk the full list
  // continuing from where session 1 left off (indices shift by 1 for the
  // checkpoint slot).
  const question = atCheckpoint
    ? undefined
    : step < CHECKPOINT_INDEX
      ? session1[step]
      : fullQuestions[step - 1];

  // True on the final question of the full walk. Steps are offset by 1 for
  // the checkpoint slot, so the last question sits at index fullQuestions.length.
  const isLastQuestion = step === fullQuestions.length;

  function collect(): OnboardingDraft {
    const payload: OnboardingDraft = {
      name,
      doing,
      people,
      workingOn,
      styles,
    };
    const g = goals.trim();
    const r = rightNow.trim();
    const b = boundaries.trim();
    const v = values.trim();
    if (g) payload.goals = g;
    if (r) payload.rightNow = r;
    if (b) payload.boundaries = b;
    if (v) payload.values = v;
    return payload;
  }

  function complete() {
    onComplete(collect());
  }

  function goNext() {
    if (isLastQuestion) {
      complete();
      return;
    }
    onDraftChange?.(collect());
    setStep((s) => s + 1);
  }

  function goBack() {
    setStep((s) => Math.max(0, s - 1));
  }

  function finishAtCheckpoint() {
    // Delegate to complete() so hydrated optional fields are preserved.
    // For a first-time user with blank optionals, complete() trims and
    // omits them, so the payload is identical.
    complete();
  }

  function keepGoing() {
    onDraftChange?.(collect());
    setStep(CHECKPOINT_INDEX + 1);
  }

  function addPerson() {
    const n = personName.trim();
    if (!n) return;
    setPeople((p) => [...p, { name: n, who: personWho.trim() }]);
    setPersonName('');
    setPersonWho('');
  }

  function removePerson(index: number) {
    setPeople((p) => p.filter((_, i) => i !== index));
  }

  function toggleStyle(value: CommStyle) {
    setStyles((s) =>
      s.includes(value) ? s.filter((v) => v !== value) : [...s, value],
    );
  }

  const inputClass =
    'w-full rounded-2xl border border-slate-200 bg-white px-5 py-4 text-lg ' +
    'text-slate-900 shadow-sm outline-none transition ' +
    'focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100';

  const textareaValues: Record<string, string> = {
    doing,
    workingOn,
    goals,
    rightNow,
    boundaries,
    values,
  };
  const textareaSetters: Record<string, (v: string) => void> = {
    doing: setDoing,
    workingOn: setWorkingOn,
    goals: setGoals,
    rightNow: setRightNow,
    boundaries: setBoundaries,
    values: setValues,
  };

  // ---- Checkpoint screen ----
  if (atCheckpoint) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900 sm:px-6">
        <div className="w-full max-w-xl text-center">
          <h1 className="text-2xl font-semibold leading-snug text-slate-900 sm:text-3xl">
            That's enough to make your AI personal.
          </h1>
          <p className="mt-4 text-base text-slate-500">
            You can stop here and start using your context — or keep going to
            add your goals, style, and boundaries. It's optional, and you can
            always add more later.
          </p>
          <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={finishAtCheckpoint}
              className="min-h-11 rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Finish
            </button>
            <button
              type="button"
              onClick={keepGoing}
              className="min-h-11 rounded-full px-6 py-3 text-base font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Keep going (optional)
            </button>
          </div>
          <div className="mt-8">
            <button
              type="button"
              onClick={goBack}
              className="min-h-11 rounded-full px-6 py-3 text-sm font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Back
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!question) return null;

  // Progress label + indicator.
  const sessionQuestions = questions.filter(
    (q) => q.session === question.session,
  );
  const indexInSession =
    sessionQuestions.findIndex((q) => q.id === question.id) + 1;
  const progressLabel =
    question.session === 1
      ? `Question ${step + 1} of ${session1.length}`
      : `${sessionLabels[question.session]} — ${indexInSession} of ${sessionQuestions.length}`;
  const primaryLabel = isLastQuestion ? 'Finish' : 'Next';

  // Progress bar cells: session 1 walks its own cells; the later walk shows
  // cells for all later questions.
  const barQuestions = question.session === 1 ? session1 : laterQuestions;
  const barActiveIndex =
    question.session === 1
      ? step
      : laterQuestions.findIndex((q) => q.id === question.id);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <div className="w-full max-w-xl">
        {/* Progress */}
        <div className="mb-8">
          <p className="mb-3 text-sm font-medium text-slate-500">
            {progressLabel}
          </p>
          <div
            className="flex gap-2"
            role="progressbar"
            aria-valuenow={barActiveIndex + 1}
            aria-valuemin={1}
            aria-valuemax={barQuestions.length}
          >
            {barQuestions.map((q, i) => (
              <span
                key={q.id}
                className={`h-2 flex-1 rounded-full transition-colors ${
                  i <= barActiveIndex ? 'bg-indigo-500' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Question */}
        <h1 className="text-2xl font-semibold leading-snug text-slate-900 sm:text-3xl">
          {question.prompt}
        </h1>
        {question.helper && (
          <p className="mt-3 text-base text-slate-500">{question.helper}</p>
        )}

        <div className="mt-8">
          {question.type === 'text' && (
            <input
              type="text"
              aria-label={question.prompt}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              autoFocus
            />
          )}

          {/* Optional import accelerant — first (name) step only. */}
          {step === 0 && (
            <div className="mt-5">
              {!importOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setImportOpen(true);
                    setImportResult(null);
                  }}
                  className="min-h-11 rounded-full px-4 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  Have a resume or bio? Paste it to pre-fill
                </button>
              )}

              {importOpen && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-sm text-slate-500">
                    Paste a resume or short bio and I'll take a best-effort
                    guess at a couple of answers. You review and edit everything
                    — nothing is sent anywhere.
                  </p>
                  <textarea
                    aria-label="Paste your resume or bio"
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    rows={6}
                    className={`${inputClass} mt-3 resize-none text-base`}
                    autoFocus
                  />
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={prefillFromImport}
                      className="min-h-11 rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                    >
                      Pre-fill from this
                    </button>
                    <button
                      type="button"
                      onClick={cancelImport}
                      className="min-h-11 rounded-full px-5 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {importResult === 'filled' && (
                <p className="mt-3 text-sm text-emerald-700">
                  Pre-filled what I could — review each answer as you go.
                </p>
              )}
              {importResult === 'empty' && (
                <p className="mt-3 text-sm text-slate-500">
                  I couldn't pull much from that — no problem, just answer below.
                </p>
              )}
            </div>
          )}

          {question.type === 'textarea' && (
            <textarea
              aria-label={question.prompt}
              value={textareaValues[question.id]}
              onChange={(e) => textareaSetters[question.id](e.target.value)}
              rows={4}
              className={`${inputClass} resize-none`}
              autoFocus
            />
          )}

          {question.type === 'people' && (
            <div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  aria-label="Name"
                  placeholder="Name"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  className={inputClass}
                />
                <input
                  type="text"
                  aria-label="Who they are"
                  placeholder="e.g. husband, shift worker"
                  value={personWho}
                  onChange={(e) => setPersonWho(e.target.value)}
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={addPerson}
                className="mt-3 inline-flex min-h-11 items-center rounded-full border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-base font-medium text-indigo-700 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                Add person
              </button>

              {people.length > 0 && (
                <ul className="mt-5 flex flex-col gap-2">
                  {people.map((p, i) => (
                    <li
                      key={`${p.name}-${i}`}
                      className="flex items-center justify-between rounded-2xl bg-white px-5 py-3 shadow-sm"
                    >
                      <span className="text-lg">
                        <span className="font-medium">{p.name}</span>
                        {p.who && (
                          <span className="text-slate-500"> — {p.who}</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => removePerson(i)}
                        aria-label={`Remove ${p.name}`}
                        className="rounded-full px-3 py-1 text-sm font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {question.type === 'styles' && (
            <div className="flex flex-wrap gap-3">
              {styleOptions.map((opt) => {
                const active = styles.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleStyle(opt.value)}
                    className={`inline-flex min-h-11 items-center rounded-full border px-5 py-3 text-base font-medium shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
                      active
                        ? 'border-indigo-500 bg-indigo-500 font-semibold text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="mt-10 flex items-center gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={goBack}
              className="min-h-11 rounded-full px-6 py-3 text-base font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Back
            </button>
          )}
          <div className="ml-auto flex items-center gap-3">
            {onCancel && (
              <>
                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-11 rounded-full px-5 py-3 text-base font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={complete}
                  className="min-h-11 rounded-full border border-indigo-200 bg-indigo-50 px-6 py-3 text-base font-medium text-indigo-700 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  Save &amp; close
                </button>
              </>
            )}
            <button
              type="button"
              onClick={goNext}
              className="min-h-11 rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              {primaryLabel}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
