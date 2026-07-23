import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { VaultReview } from './VaultReview';
import type { Pack, Vault } from './types';

function makeVault(packOverrides: Partial<Pack> = {}): Vault {
  return {
    identity: {
      name: 'Maria',
      doing: 'I keep books for small shops.',
      styles: ['short-direct'],
    },
    packs: [
      {
        id: 'pack-1',
        label: 'Everyday',
        people: [{ name: 'Tom', who: 'husband' }],
        workingOn: 'Grow to ten clients.',
        include: { name: true, doing: true, howToHelp: true },
        updatedAt: 0,
        reviewedAt: 0,
        ...packOverrides,
      },
    ],
    activePackId: 'pack-1',
    updatedAt: 0,
  };
}

describe('VaultReview', () => {
  it('renders populated fields as friendly cards', () => {
    render(<VaultReview vault={makeVault()} onEdit={vi.fn()} />);

    const me = screen.getByRole('region', { name: /^me$/i });
    expect(me).toHaveTextContent('Maria');
    expect(me).toHaveTextContent('I keep books for small shops.');

    const people = screen.getByRole('region', { name: /my people/i });
    expect(people).toHaveTextContent('Tom — husband');

    const style = screen.getByRole('region', { name: /my style/i });
    expect(style).toHaveTextContent('Short & direct');
    expect(style).not.toHaveTextContent('short-direct');

    expect(
      screen.getByRole('region', { name: /what i'm working toward/i }),
    ).toHaveTextContent('Grow to ten clients.');
  });

  it('skips cards whose source field is empty', () => {
    render(
      <VaultReview
        vault={makeVault({ people: [], rightNow: undefined })}
        onEdit={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('region', { name: /my people/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: /right now/i }),
    ).not.toBeInTheDocument();
  });

  it('calls onEdit with the section key when Edit is clicked', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<VaultReview vault={makeVault()} onEdit={onEdit} />);

    const me = screen.getByRole('region', { name: /^me$/i });
    await user.click(within(me).getByRole('button', { name: /edit/i }));

    expect(onEdit).toHaveBeenCalledWith('me');
  });
});
