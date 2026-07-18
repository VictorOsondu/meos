import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { IdeasSection } from './IdeasSection';
import { generatePromptStarters } from './promptStarters';
import type { Vault } from '../vault/types';

const vault: Vault = {
  name: 'a nurse',
  doing: 'I run a small night-shift ward',
  people: [{ name: 'Tom', who: 'husband' }],
  workingOn: 'getting my sleep schedule back on track',
  styles: ['warm-encouraging'],
  updatedAt: 0,
};

describe('IdeasSection', () => {
  it('renders the heading and at least one starter', () => {
    render(<IdeasSection vault={vault} />);
    expect(screen.getByText(/ideas to try/i)).toBeInTheDocument();
    const first = generatePromptStarters(vault)[0];
    expect(screen.getByText(first)).toBeInTheDocument();
  });

  it('copies a starter and shows "Copied!"', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    render(<IdeasSection vault={vault} />);

    const first = generatePromptStarters(vault)[0];
    const copyButtons = screen.getAllByRole('button', { name: /copy/i });
    await user.click(copyButtons[0]);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(first);
    expect(await screen.findByRole('status')).toHaveTextContent(/copied!/i);
  });
});
