import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { InstallGuide } from './InstallGuide';

describe('InstallGuide', () => {
  it('defaults to ChatGPT and shows its steps', () => {
    render(<InstallGuide blockText="MY CONTEXT" />);
    expect(
      screen.getByRole('button', { name: /chatgpt/i }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Customize ChatGPT/i)).toBeInTheDocument();
  });

  it('switching to Claude shows a Claude step and hides ChatGPT text', async () => {
    const user = userEvent.setup();
    render(<InstallGuide blockText="MY CONTEXT" />);

    await user.click(screen.getByRole('button', { name: /^claude$/i }));

    expect(screen.getAllByText(/Project/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Customize ChatGPT/i)).not.toBeInTheDocument();
  });

  it('copies the block text and shows "Copied!"', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    render(<InstallGuide blockText="MY CONTEXT" />);

    await user.click(
      screen.getByRole('button', { name: /copy context block/i }),
    );

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('MY CONTEXT');
    expect(await screen.findByRole('status')).toHaveTextContent(/copied!/i);
  });
});
