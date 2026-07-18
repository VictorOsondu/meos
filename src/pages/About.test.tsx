import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { About } from './About';

describe('About', () => {
  it('states the privacy reassurance in plain language', () => {
    render(<About onBack={() => {}} />);
    expect(screen.getByText(/only on this device/i)).toBeInTheDocument();
    expect(screen.getByText(/No account/i)).toBeInTheDocument();
  });

  it('credits the open-source LifeOS project with a link to the repo', () => {
    render(<About onBack={() => {}} />);
    const link = screen.getByRole('link', { name: /lifeos/i });
    expect(link).toHaveAttribute(
      'href',
      'https://github.com/danielmiessler/LifeOS',
    );
  });

  it('calls onBack once when Back is clicked', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<About onBack={onBack} />);
    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
