import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { Landing } from './Landing';

describe('Landing', () => {
  it('renders the promise headline', () => {
    render(<Landing onGetStarted={() => {}} />);
    expect(
      screen.getByRole('heading', { name: /your ai finally gets you/i }),
    ).toBeInTheDocument();
  });

  it('reassures that the profile stays on the user device and cannot be seen', () => {
    render(<Landing onGetStarted={() => {}} />);
    expect(screen.getByText(/on your device/i)).toBeInTheDocument();
    expect(screen.getByText(/can't see it/i)).toBeInTheDocument();
  });

  it('calls onGetStarted once when the Get started button is clicked', async () => {
    const user = userEvent.setup();
    const onGetStarted = vi.fn();
    render(<Landing onGetStarted={onGetStarted} />);
    await user.click(screen.getByRole('button', { name: /get started/i }));
    expect(onGetStarted).toHaveBeenCalledTimes(1);
  });
});
