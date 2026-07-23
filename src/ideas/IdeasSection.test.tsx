import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { IdeasSection } from './IdeasSection';
import { generatePromptStarters } from './promptStarters';
import type { Identity, Pack, Vault } from '../vault/types';

const identity: Identity = {
  name: 'a nurse',
  doing: 'I run a small night-shift ward',
  styles: ['warm-encouraging'],
};

const pack: Pack = {
  id: 'p',
  label: 'Work',
  people: [{ name: 'Tom', who: 'husband' }],
  workingOn: 'getting my sleep schedule back on track',
  include: { name: true, doing: true, howToHelp: true },
  updatedAt: 0,
  reviewedAt: 0,
};

const vault: Vault = {
  identity,
  packs: [pack],
  activePackId: 'p',
  updatedAt: 0,
};

describe('IdeasSection', () => {
  it('renders the heading and at least one starter', () => {
    render(<IdeasSection vault={vault} />);
    expect(screen.getByText(/ideas to try/i)).toBeInTheDocument();
    const first = generatePromptStarters(identity, pack)[0];
    expect(screen.getByText(first)).toBeInTheDocument();
  });

  it('copies a starter and shows "Copied!"', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    render(<IdeasSection vault={vault} />);

    const first = generatePromptStarters(identity, pack)[0];
    const copyButtons = screen.getAllByRole('button', { name: /copy/i });
    await user.click(copyButtons[0]);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(first);
    expect(await screen.findByRole('status')).toHaveTextContent(/copied!/i);
  });
});
