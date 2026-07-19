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
    await user.click(screen.getByRole('button', { name: /next/i }));

    // Checkpoint — finish without the optional sessions.
    expect(
      screen.getByRole('heading', { name: /make your ai personal/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^finish$/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Maria',
        doing: expect.any(String),
        people: [{ name: 'Tom', who: 'husband' }],
        styles: expect.arrayContaining(['short-direct']),
      }),
    );
    const payload = onComplete.mock.calls[0][0];
    expect(payload).not.toHaveProperty('updatedAt');
    expect(payload).not.toHaveProperty('goals');
    expect(payload).not.toHaveProperty('values');
  });

  it('advancing without answering completes with empty-ish values', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Onboarding onComplete={onComplete} />);

    // Next always advances; all answers are optional. 5 clicks walk Q1–Q5.
    for (let i = 0; i < 5; i++) {
      await user.click(screen.getByRole('button', { name: /next/i }));
    }
    // Now at the checkpoint — finish here.
    await user.click(screen.getByRole('button', { name: /^finish$/i }));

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

  it('Keep going collects optional fields and omits blank ones', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Onboarding onComplete={onComplete} />);

    // Walk Session 1 (all skippable).
    for (let i = 0; i < 5; i++) {
      await user.click(screen.getByRole('button', { name: /next/i }));
    }

    // Checkpoint → keep going.
    await user.click(screen.getByRole('button', { name: /keep going/i }));

    // Session 2: goals filled, rightNow skipped.
    await user.type(screen.getByRole('textbox'), 'Ship the thing.');
    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.click(screen.getByRole('button', { name: /next/i })); // skip rightNow

    // Session 3: boundaries skipped, values filled.
    await user.click(screen.getByRole('button', { name: /next/i })); // skip boundaries
    await user.type(screen.getByRole('textbox'), 'Honesty.');
    await user.click(screen.getByRole('button', { name: /^finish$/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    const payload = onComplete.mock.calls[0][0];
    expect(payload.goals).toBe('Ship the thing.');
    expect(payload.values).toBe('Honesty.');
    expect(payload).not.toHaveProperty('rightNow');
    expect(payload).not.toHaveProperty('boundaries');
  });

  it('hydrates optional fields on edit (goals visible after Keep going)', async () => {
    const user = userEvent.setup();
    render(
      <Onboarding
        onComplete={vi.fn()}
        initial={{
          name: 'Maria',
          doing: '',
          people: [],
          workingOn: '',
          styles: [],
          goals: 'grow',
        }}
      />,
    );

    // Walk Session 1 to the checkpoint.
    for (let i = 0; i < 5; i++) {
      await user.click(screen.getByRole('button', { name: /next/i }));
    }
    await user.click(screen.getByRole('button', { name: /keep going/i }));

    // Session 2 first question is goals, pre-filled from initial.
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe(
      'grow',
    );
  });

  it('preserves hydrated optional fields when finishing at the checkpoint', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(
      <Onboarding
        onComplete={onComplete}
        initial={{
          name: 'Maria',
          doing: 'bookkeeper',
          people: [],
          workingOn: 'x',
          styles: [],
          goals: 'grow to 6 clients',
        }}
      />,
    );

    // Walk Session 1 (fields pre-filled) to the checkpoint, then Finish.
    for (let i = 0; i < 5; i++) {
      await user.click(screen.getByRole('button', { name: /next/i }));
    }
    await user.click(screen.getByRole('button', { name: /^finish$/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    const payload = onComplete.mock.calls[0][0];
    expect(payload.goals).toBe('grow to 6 clients');
  });

  it('calls onDraftChange with collected answers on step advance', async () => {
    const user = userEvent.setup();
    const onDraftChange = vi.fn();
    render(<Onboarding onComplete={vi.fn()} onDraftChange={onDraftChange} />);

    await user.type(screen.getByRole('textbox'), 'Maria');
    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(onDraftChange).toHaveBeenCalled();
    expect(onDraftChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: 'Maria' }),
    );
  });

  it('pre-fills name and doing from pasted resume text on step 0', async () => {
    const user = userEvent.setup();
    render(<Onboarding onComplete={vi.fn()} />);

    // Reveal the import panel.
    await user.click(
      screen.getByRole('button', { name: /paste it to pre-fill/i }),
    );

    const textarea = screen.getByLabelText(/paste your resume or bio/i);
    await user.type(
      textarea,
      'Maria Gomez{enter}Summary{enter}Experienced bookkeeper running a small local practice.',
    );
    await user.click(screen.getByRole('button', { name: /pre-fill from this/i }));

    // Confirmation shows and the name input now holds the parsed name.
    expect(screen.getByText(/review each answer as you go/i)).toBeInTheDocument();
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe(
      'Maria Gomez',
    );

    // Advancing to the doing step shows the pre-filled summary.
    await user.click(screen.getByRole('button', { name: /next/i }));
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toContain(
      'bookkeeper',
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

  const editVault = {
    name: 'Maria',
    doing: 'bookkeeper',
    people: [],
    workingOn: 'x',
    styles: [],
    rightNow: 'Buried in filings',
  };

  it('startSection opens directly at the matching question', () => {
    render(
      <Onboarding
        onComplete={vi.fn()}
        initial={editVault}
        startSection="rightNow"
      />,
    );

    expect(
      screen.getByRole('heading', { name: /hard or stressful right now/i }),
    ).toBeInTheDocument();
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe(
      'Buried in filings',
    );
  });

  it('shows Cancel when onCancel is provided and calls it without completing', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const onCancel = vi.fn();
    render(
      <Onboarding
        onComplete={onComplete}
        onCancel={onCancel}
        initial={editVault}
        startSection="rightNow"
      />,
    );

    await user.click(screen.getByRole('button', { name: /cancel/i }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('Save & close completes immediately with the edited answer', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(
      <Onboarding
        onComplete={onComplete}
        onCancel={vi.fn()}
        initial={editVault}
        startSection="rightNow"
      />,
    );

    const box = screen.getByRole('textbox');
    await user.clear(box);
    await user.type(box, 'Prepping a big client pitch');
    await user.click(screen.getByRole('button', { name: /save & close/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    const payload = onComplete.mock.calls[0][0];
    expect(payload.rightNow).toBe('Prepping a big client pitch');
    expect(payload.name).toBe('Maria');
  });

  it('does not show Cancel or Save & close outside edit mode', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    expect(
      screen.queryByRole('button', { name: /save & close/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^cancel$/i }),
    ).not.toBeInTheDocument();
  });
});
