import { useState } from 'react';
import type { CommStyle, Person, Vault } from '../vault/types';
import { questions, styleOptions } from './questions';

interface OnboardingProps {
  onComplete: (vault: Omit<Vault, 'updatedAt'>) => void;
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0);

  const [name, setName] = useState('');
  const [doing, setDoing] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [workingOn, setWorkingOn] = useState('');
  const [styles, setStyles] = useState<CommStyle[]>([]);

  // Draft inputs for the people step.
  const [personName, setPersonName] = useState('');
  const [personWho, setPersonWho] = useState('');

  const question = questions[step];
  const isLast = step === questions.length - 1;

  function goNext() {
    if (isLast) {
      onComplete({ name, doing, people, workingOn, styles });
      return;
    }
    setStep((s) => s + 1);
  }

  function goBack() {
    setStep((s) => Math.max(0, s - 1));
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

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <div className="w-full max-w-xl">
        {/* Progress */}
        <div className="mb-8">
          <p className="mb-3 text-sm font-medium text-slate-500">
            Question {step + 1} of {questions.length}
          </p>
          <div
            className="flex gap-2"
            role="progressbar"
            aria-valuenow={step + 1}
            aria-valuemin={1}
            aria-valuemax={questions.length}
          >
            {questions.map((q, i) => (
              <span
                key={q.id}
                className={`h-2 flex-1 rounded-full transition-colors ${
                  i <= step ? 'bg-indigo-500' : 'bg-slate-200'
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

          {question.type === 'textarea' && (
            <textarea
              aria-label={question.prompt}
              value={question.id === 'doing' ? doing : workingOn}
              onChange={(e) =>
                question.id === 'doing'
                  ? setDoing(e.target.value)
                  : setWorkingOn(e.target.value)
              }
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
                className="mt-3 rounded-full border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-base font-medium text-indigo-700 transition hover:bg-indigo-100"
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
                        className="rounded-full px-3 py-1 text-sm font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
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
                    className={`rounded-full px-5 py-3 text-base font-medium transition ${
                      active
                        ? 'bg-indigo-500 text-white shadow-sm'
                        : 'bg-white text-slate-700 shadow-sm hover:bg-slate-100'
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
              className="rounded-full px-6 py-3 text-base font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              Back
            </button>
          )}
          <div className="ml-auto flex items-center gap-3">
            <button
              type="button"
              onClick={goNext}
              className="rounded-full px-6 py-3 text-base font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={goNext}
              className="rounded-full bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              {isLast ? 'Finish' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
