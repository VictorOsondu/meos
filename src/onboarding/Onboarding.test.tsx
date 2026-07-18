import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { Onboarding } from './Onboarding';

describe('Onboarding', () => {
  it('walks the full path and assembles the vault', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Onboarding onComplete={onComplete} />);

    // Q1 name
    await user.type(screen.getByRole('textbox'), 'Maria');
    await user.click(screen.getByRole('button', { name: /next/i }));

    // Q2 doing
    await user.type(screen.getByRole('textbox'), 'I keep books for small shops.');
    await user.click(screen.getByRole('button', { name: /next/i }));

    // Q3 people
    await user.type(screen.getByLabelText(/name/i), 'Tom');
    await user.type(screen.getByLabelText(/who/i), 'husband');
    await user.click(screen.getByRole('button', { name: /add person/i }));
    expect(screen.getByText(/tom/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /next/i }));

    // Q4 workingOn
    await user.type(screen.getByRole('textbox'), 'Grow to ten clients.');
    await user.click(screen.getByRole('button', { name: /next/i }));

    // Q5 styles
    await user.click(screen.getByRole('button', { name: /short & direct/i }));
    await user.click(screen.getByRole('button', { name: /finish/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Maria',
        doing: expect.any(String),
        people: [{ name: 'Tom', who: 'husband' }],
        styles: expect.arrayContaining(['short-direct']),
      }),
    );
    expect(onComplete.mock.calls[0][0]).not.toHaveProperty('updatedAt');
  });

  it('advancing without answering completes with empty-ish values', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Onboarding onComplete={onComplete} />);

    // Next always advances; all answers are optional.
    for (let i = 0; i < 4; i++) {
      await user.click(screen.getByRole('button', { name: /next/i }));
    }
    await user.click(screen.getByRole('button', { name: /finish/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '',
        doing: '',
        people: [],
        workingOn: '',
        styles: [],
      }),
    );
  });

  it('hydrates the first question from initial answers', () => {
    render(
      <Onboarding
        onComplete={vi.fn()}
        initial={{
          name: 'Maria',
          doing: '',
          people: [],
          workingOn: '',
          styles: [],
        }}
      />,
    );

    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe(
      'Maria',
    );
  });
});
