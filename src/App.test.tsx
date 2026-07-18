import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import App from './App';
import {
  clearVault, saveVault, saveDraft, clearDraft, loadDraft,
} from './vault/store';
import type { Vault } from './vault/types';

const sampleVault: Vault = {
  name: 'Ada Lovelace',
  doing: 'I write about analytical engines',
  people: [{ name: 'Charles', who: 'collaborator' }],
  workingOn: 'the first algorithm',
  styles: ['short-direct'],
  updatedAt: 1_700_000_000_000,
};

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
    await saveVault(sampleVault);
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
    await saveVault(sampleVault);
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

  it('Start over clears the onboarding draft', async () => {
    await saveVault(sampleVault);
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

    // Lands on the landing screen and the draft is gone.
    expect(
      await screen.findByRole('button', { name: /get started/i }),
    ).toBeInTheDocument();
    expect(await loadDraft()).toBeNull();
  });

  it('install guide copies the SAME text the block screen currently shows', async () => {
    await saveVault(sampleVault);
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
