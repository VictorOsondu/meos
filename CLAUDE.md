# MeOS

A free, **local-first** web app: the user answers a few friendly questions, and MeOS turns
them into a plain-text **Context Block** they paste into their own AI (ChatGPT / Claude /
Gemini / any) so it understands their life. Clean-room reimagining of the ideas in
[LifeOS](https://github.com/danielmiessler/LifeOS) (not a fork; ~0 shared code).

Repo: <https://github.com/VictorOsondu/meos> (public, branch `master`).

## Product principles (don't violate these)
- **Local-first / private.** The vault lives on-device in IndexedDB. There is **no backend,
  no accounts, no telemetry, no network calls.** Keep it that way — adding a server call is a
  product decision, not a refactor.
- **AI-agnostic, BYO-AI.** We never call an LLM ourselves. The Context Block is universal
  plain text; the user pastes it into whatever AI they use. (Only exception on the roadmap: an
  optional BYO-key import enhancement — not built.)
- **No jargon in the UI.** The brand is "MeOS" but user-facing copy stays plain. Never surface
  LifeOS terms (TELOS / ISA / DA / "OS" / daemons). Tone: calm, anti-overwhelm, reassuring.
- **"Context Block" is the core feature name — keep it.** Only "MeOS" is the brand.

## Commands

```bash
npm run dev        # vite dev server (http://localhost:5173)
npm run build      # tsc + vite build → dist/
npm run preview    # preview the production build
npm run test:run   # vitest run (all suites, CI-style)
npm run test       # vitest watch
```

## Architecture (screens are a state enum in App.tsx, no router lib)
Flow: `landing → onboarding → block` (plus `edit`, `about`). App.tsx is the impure shell.
- `src/vault/generateContextBlock.ts` — **the core.** Pure `(vault, options) → string`.
  Voice (first/third person), length (compact/standard/detailed), style-code→phrase mapping.
- `src/vault/types.ts` — `Vault`, `BlockOptions`, `Person`, `CommStyle`, `OnboardingDraft`.
- `src/vault/store.ts` — IndexedDB via `idb-keyval`. Keys: `'vault'`, `'onboarding-draft'`.
- `src/vault/backup.ts` / `backupIo.ts` — versioned JSON backup/restore, `APP_TAG='meos'`,
  validation + gentle repair (prototype-pollution-safe whitelist rebuild).
- `src/vault/exportVault.ts` / `downloadVault.ts` — markdown export.
- `src/onboarding/` — `Onboarding.tsx` (Sessions 1–3 with a checkpoint after S1),
  `questions.ts`, `importText.ts` (local heuristic resume/bio pre-fill — no AI).
- `src/block/` — `BlockScreen.tsx` (controlled voice/length + copy), `InstallGuide.tsx`
  (per-tool setup), `installGuides.ts`, `copyToClipboard.ts`.
- `src/ideas/` — `promptStarters.ts` (pure, personalized "Ideas to try") + `IdeasSection.tsx`.
- `src/vault/VaultReview.tsx`, `src/landing/Landing.tsx`, `src/pages/About.tsx`.

## Conventions & gotchas
- **Purity discipline.** These modules MUST stay pure — no `Date.now`/`Math.random`/IO/globals:
  `generateContextBlock`, `promptStarters`, `importText`, `backup`, `exportVault`.
  `Date.now()` lives ONLY in `App.tsx` (stamps `updatedAt` on save). Tests pass `updatedAt` in.
- **Tailwind v4.** Config is `@import "tailwindcss"` in `index.css` + `@tailwindcss/vite`
  plugin. There is **no `tailwind.config.js`**. Use **literal class strings only** — v4 does not
  emit dynamically interpolated classes like `` `bg-${x}-500` ``. Always spell them out.
- **Node / Vite pin.** The dev machine runs Node 20.12; deps are pinned to Vite 7 / jsdom 26
  because the newest tooling requires Node 20.19+. Vite prints a harmless Node-version warning;
  the build still succeeds. Don't "fix" this by bumping Vite unless Node is upgraded first.
- **Clipboard.** Use `copyToClipboard(text)` (async API → `execCommand` fallback → boolean).
  Never call `navigator.clipboard.writeText` directly; it rejects silently when the document
  isn't focused / permission denied / insecure context.
- **Deploy is static.** `netlify.toml` / `vercel.json` build `dist/` with SPA fallback.

## Testing (TDD)
- Vitest + @testing-library/react + jsdom. `src/test/setup.ts` wires `@testing-library/jest-dom`
  and `fake-indexeddb/auto` (so the store works in tests).
- **Mock `navigator.clipboard` AFTER `userEvent.setup()`** (user-event installs its own stub).
- `document.execCommand` doesn't exist in jsdom — assign it directly, don't `vi.spyOn` it.
- Write tests first; add a regression test with every bug fix. Keep pure logic fully covered.

## GitHub
Pushes go to `VictorOsondu/meos`. The `gh` CLI must have **VictorOsondu** as the active
account (`gh auth switch --user VictorOsondu`) for pushes to authenticate.
