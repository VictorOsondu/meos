import { render, screen } from '@testing-library/react';
import { beforeEach, describe, it, expect } from 'vitest';
import App from './App';
import { clearVault, saveVault } from './vault/store';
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
});
