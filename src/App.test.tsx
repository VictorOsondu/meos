import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import App from './App';
import {
  clearVault, loadVault, saveVault, saveDraft, clearDraft, loadDraft,
} from './vault/store';
import type { Vault } from './vault/types';

const OLD_STAMP = 1_700_000_000_000;

// Build a new-shape (identity + packs) vault. `stamp` drives the active pack's
// reviewedAt (freshness) as well as vault/pack updatedAt; `rightNow` is the one
// situational field some tests seed for the per-card edit / refresh-nudge flows.
function makeVault(opts: { stamp?: number; rightNow?: string } = {}): Vault {
  const stamp = opts.stamp ?? OLD_STAMP;
  return {
    identity: {
      name: 'Ada Lovelace',
      doing: 'I write about analytical engines',
      styles: ['short-direct'],
    },
    packs: [
      {
        id: 'pack-1',
        label: 'Everyday',
        people: [{ name: 'Charles', who: 'collaborator' }],
        workingOn: 'the first algorithm',
        rightNow: opts.rightNow,
        include: { name: true, doing: true, howToHelp: true },
        updatedAt: stamp,
        reviewedAt: stamp,
      },
    ],
    activePackId: 'pack-1',
    updatedAt: stamp,
  };
}

describe('App', () => {
  beforeEach(async () => {
    await clearVault();
    await clearDraft();
  });

  it('shows the landing screen with a Get started affordance when no vault is saved', async () => {
    render(<App />);
    expect(
      await screen.findByRole('button', { name: /get started/i }),
    ).toBeInTheDocument();
  });

  it('boots directly into the block screen when a vault is already saved', async () => {
    await saveVault(makeVault());
    render(<App />);

    // Block screen renders the context block; the saved name appears in it.
    expect(
      await screen.findByRole('heading', { name: /your context block/i }),
    ).toBeInTheDocument();
    const block = await screen.findByLabelText('Context Block');
    expect((block as HTMLTextAreaElement).value).toContain('Ada Lovelace');
  });

  it('resumes onboarding from a saved draft (name pre-filled) when no vault exists', async () => {
    await saveDraft({
      name: 'Maria',
      doing: 'bookkeeper',
      people: [],
      workingOn: '',
      styles: [],
    });
    render(<App />);

    const input = (await screen.findByDisplayValue('Maria')) as HTMLInputElement;
    expect(input.value).toBe('Maria');
  });

  it('clears the draft when onboarding completes', async () => {
    await saveDraft({
      name: 'Maria',
      doing: '',
      people: [],
      workingOn: '',
      styles: [],
    });
    const user = userEvent.setup();
    render(<App />);

    // Resumes at Q1 with the draft's name; walk to the checkpoint and finish.
    await screen.findByDisplayValue('Maria');
    for (let i = 0; i < 5; i++) {
      await user.click(await screen.findByRole('button', { name: /next/i }));
    }
    await user.click(await screen.findByRole('button', { name: /^finish$/i }));

    // Vault is now saved and the draft is gone.
    await screen.findByRole('heading', { name: /your context block/i });
    expect(await loadDraft()).toBeNull();
  });

  it('reaches the About & Privacy page from landing and Back returns to landing', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      await screen.findByRole('button', { name: /about & privacy/i }),
    );

    // About content is shown.
    expect(
      await screen.findByRole('heading', { name: /about & privacy/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/only on this device/i)).toBeInTheDocument();

    // Back returns to the landing screen.
    await user.click(screen.getByRole('button', { name: /^back$/i }));
    expect(
      await screen.findByRole('button', { name: /get started/i }),
    ).toBeInTheDocument();
  });

  it('opens About from the block screen and Back returns to the block screen', async () => {
    await saveVault(makeVault());
    const user = userEvent.setup();
    render(<App />);

    // Booted into the block screen.
    await screen.findByRole('heading', { name: /your context block/i });

    await user.click(
      await screen.findByRole('button', { name: /about & privacy/i }),
    );
    expect(
      await screen.findByRole('heading', { name: /about & privacy/i }),
    ).toBeInTheDocument();

    // Back returns to the block screen, not the landing screen.
    await user.click(screen.getByRole('button', { name: /^back$/i }));
    expect(
      await screen.findByRole('heading', { name: /your context block/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /get started/i }),
    ).not.toBeInTheDocument();
  });

  it('Start over asks for confirmation and Cancel keeps everything', async () => {
    await saveVault(makeVault());
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });

    await user.click(screen.getByRole('button', { name: /start over/i }));

    // Nothing is deleted yet; a confirmation is shown instead.
    expect(screen.getByText(/can't be undone/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /get started/i }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /keep my answers/i }));

    // Still on the block screen with the vault intact.
    expect(
      screen.getByRole('heading', { name: /your context block/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/can't be undone/i)).not.toBeInTheDocument();
  });

  it('Start over deletes the vault and draft only after confirming', async () => {
    await saveVault(makeVault());
    await saveDraft({
      name: 'Maria',
      doing: '',
      people: [],
      workingOn: '',
      styles: [],
    });
    const user = userEvent.setup();
    render(<App />);

    // Booted into the block screen.
    await screen.findByRole('heading', { name: /your context block/i });

    await user.click(screen.getByRole('button', { name: /start over/i }));
    await user.click(
      screen.getByRole('button', { name: /yes, delete everything/i }),
    );

    // Lands on the landing screen and the draft is gone.
    expect(
      await screen.findByRole('button', { name: /get started/i }),
    ).toBeInTheDocument();
    expect(await loadDraft()).toBeNull();
  });

  it('per-card Edit opens onboarding at that question and Cancel returns to the block', async () => {
    await saveVault(makeVault({ rightNow: 'Buried in filings' }));
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });

    const card = screen.getByRole('region', { name: /^right now$/i });
    await user.click(within(card).getByRole('button', { name: /edit/i }));

    // Onboarding opens directly at the Right now question, pre-filled.
    expect(
      await screen.findByRole('heading', { name: /hard or stressful/i }),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue('Buried in filings')).toBeInTheDocument();

    // Cancel returns to the block screen without changes.
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(
      await screen.findByRole('heading', { name: /your context block/i }),
    ).toBeInTheDocument();
  });

  it('Save & close from a per-card edit updates the block immediately', async () => {
    await saveVault(makeVault({ rightNow: 'Buried in filings' }));
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });
    const card = screen.getByRole('region', { name: /^right now$/i });
    await user.click(within(card).getByRole('button', { name: /edit/i }));

    const box = await screen.findByDisplayValue('Buried in filings');
    await user.clear(box);
    await user.type(box, 'Prepping a client pitch');
    await user.click(screen.getByRole('button', { name: /save & close/i }));

    const block = (await screen.findByLabelText(
      'Context Block',
    )) as HTMLTextAreaElement;
    expect(block.value).toContain('Prepping a client pitch');
  });

  it('data card speaks plainly: "Back up" button, no JSON, no "vault"', async () => {
    await saveVault(makeVault());
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });

    expect(
      screen.getByRole('button', { name: /^back up$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/your answers live only on this device/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/json/i)).not.toBeInTheDocument();
  });

  it('requests persistent storage on boot so the browser will not evict the vault', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { persist },
    });
    await saveVault(makeVault());
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });
    expect(persist).toHaveBeenCalled();
  });

  it('shows when the answers were last updated', async () => {
    await saveVault(makeVault({ stamp: Date.now() }));
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });
    expect(screen.getByText(/last updated today/i)).toBeInTheDocument();
  });

  it('nudges a refresh when answers are older than a month', async () => {
    // makeVault() default stamp is far in the past.
    await saveVault(makeVault());
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });
    expect(screen.getByText(/it's been a while/i)).toBeInTheDocument();

    // The nudge deep-links into editing the fastest-aging answer.
    await user.click(
      screen.getByRole('button', { name: /give it a quick refresh/i }),
    );
    expect(
      await screen.findByRole('heading', { name: /hard or stressful/i }),
    ).toBeInTheDocument();
  });

  it('shows no refresh nudge when answers are recent', async () => {
    await saveVault(makeVault({ stamp: Date.now() }));
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });
    expect(screen.queryByText(/it's been a while/i)).not.toBeInTheDocument();
  });

  it('editing the active pack leaves a second pack byte-identical', async () => {
    const packB = {
      id: 'pack-2',
      label: 'Work',
      people: [{ name: 'Grace', who: 'mentor' }],
      workingOn: 'a compiler',
      include: { name: false, doing: true, howToHelp: false },
      updatedAt: OLD_STAMP,
      reviewedAt: OLD_STAMP,
    };
    const twoPack: Vault = {
      ...makeVault({ rightNow: 'Buried in filings' }),
      packs: [
        makeVault({ rightNow: 'Buried in filings' }).packs[0],
        packB,
      ],
      activePackId: 'pack-1',
    };
    await saveVault(twoPack);
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });

    // Edit a situational field on the active pack (pack-1).
    const card = screen.getByRole('region', { name: /^right now$/i });
    await user.click(within(card).getByRole('button', { name: /edit/i }));
    const box = await screen.findByDisplayValue('Buried in filings');
    await user.clear(box);
    await user.type(box, 'Prepping a client pitch');
    await user.click(screen.getByRole('button', { name: /save & close/i }));

    await screen.findByRole('heading', { name: /your context block/i });

    const saved = await loadVault(Date.now(), 'unused');
    expect(saved).not.toBeNull();
    const b = saved!.packs.find((p) => p.id === 'pack-2')!;
    expect(b).toEqual(packB); // byte-identical, include flags intact
    const a = saved!.packs.find((p) => p.id === 'pack-1')!;
    expect(a.id).toBe('pack-1');
    expect(a.label).toBe('Everyday');
    expect(a.include).toEqual({ name: true, doing: true, howToHelp: true });
    expect(a.rightNow).toBe('Prepping a client pitch');
    expect(saved!.activePackId).toBe('pack-1');
  });

  it('the last pack cannot be deleted (delete control is disabled)', async () => {
    await saveVault(makeVault());
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });

    const section = screen.getByRole('region', { name: /your packs/i });
    const del = within(section).queryByRole('button', { name: /delete/i });
    if (del) expect(del).toBeDisabled();
    else expect(del).not.toBeInTheDocument();
  });

  it('deleting a non-active pack removes it and keeps the active pack', async () => {
    const twoPack: Vault = {
      ...makeVault(),
      packs: [
        makeVault().packs[0],
        {
          id: 'pack-2',
          label: 'Work',
          people: [],
          workingOn: 'a compiler',
          include: { name: true, doing: true, howToHelp: true },
          updatedAt: OLD_STAMP,
          reviewedAt: OLD_STAMP,
        },
      ],
      activePackId: 'pack-1',
    };
    await saveVault(twoPack);
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });

    const section = screen.getByRole('region', { name: /your packs/i });
    const work = within(section).getByRole('listitem', { name: /work/i });
    await user.click(within(work).getByRole('button', { name: /delete/i }));

    const saved = await loadVault(Date.now(), 'unused');
    expect(saved!.packs).toHaveLength(1);
    expect(saved!.packs[0].id).toBe('pack-1');
    expect(saved!.activePackId).toBe('pack-1');
  });

  it('deleting the ACTIVE pack reassigns activePackId to a surviving pack', async () => {
    const twoPack: Vault = {
      ...makeVault(),
      packs: [
        makeVault().packs[0], // pack-1, the active one we will delete
        {
          id: 'pack-2',
          label: 'Work',
          people: [],
          workingOn: 'a compiler',
          include: { name: true, doing: true, howToHelp: true },
          updatedAt: OLD_STAMP,
          reviewedAt: OLD_STAMP,
        },
      ],
      activePackId: 'pack-1',
    };
    await saveVault(twoPack);
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });

    const section = screen.getByRole('region', { name: /your packs/i });
    const everyday = within(section).getByRole('listitem', { name: /everyday/i });
    await user.click(within(everyday).getByRole('button', { name: /delete/i }));

    const saved = await loadVault(Date.now(), 'unused');
    expect(saved!.packs).toHaveLength(1);
    expect(saved!.packs[0].id).toBe('pack-2');
    expect(saved!.activePackId).toBe('pack-2');
  });

  it('creating a new pack switches to it', async () => {
    await saveVault(makeVault());
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /your context block/i });

    const section = screen.getByRole('region', { name: /your packs/i });
    await user.type(within(section).getByLabelText(/new pack name/i), 'Travel');
    await user.click(within(section).getByRole('button', { name: /add pack/i }));

    const saved = await loadVault(Date.now(), 'unused');
    expect(saved!.packs).toHaveLength(2);
    const created = saved!.packs.find((p) => p.label === 'Travel')!;
    expect(created).toBeTruthy();
    expect(saved!.activePackId).toBe(created.id);
  });

  it('install guide copies the SAME text the block screen currently shows', async () => {
    await saveVault(makeVault());
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<App />);

    const block = (await screen.findByLabelText(
      'Context Block',
    )) as HTMLTextAreaElement;

    // Change voice to third-person via the BlockScreen control.
    await user.click(screen.getByRole('button', { name: /written about me/i }));

    // The visible textarea now reflects third-person.
    expect(block.value).toContain('The user is');
    const shown = block.value;

    // The InstallGuide's copy button must copy exactly what's shown.
    await user.click(
      screen.getByRole('button', { name: /copy context block/i }),
    );

    expect(writeText).toHaveBeenCalledWith(shown);
    expect(writeText.mock.calls.at(-1)?.[0]).toContain('The user is');
  });
});
