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

function makeTwoPackVault(): Vault {
  const v = makeVault();
  return {
    ...v,
    packs: [
      v.packs[0],
      {
        id: 'pack-2',
        label: 'Work',
        people: [],
        workingOn: 'Ship a compiler.',
        include: { name: true, doing: true, howToHelp: true },
        updatedAt: 0,
        reviewedAt: 0,
      },
    ],
    activePackId: 'pack-1',
  };
}

const noop = () => {};

function packHandlers() {
  return {
    onCreatePack: vi.fn(),
    onClonePack: vi.fn(),
    onRenamePack: vi.fn(),
    onDeletePack: vi.fn(),
  };
}

describe('VaultReview', () => {
  it('renders populated fields as friendly cards', () => {
    render(
      <VaultReview
        vault={makeVault()}
        onEdit={vi.fn()}
        onCreatePack={noop}
        onClonePack={noop}
        onRenamePack={noop}
        onDeletePack={noop}
      />,
    );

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
        onCreatePack={noop}
        onClonePack={noop}
        onRenamePack={noop}
        onDeletePack={noop}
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
    render(
      <VaultReview
        vault={makeVault()}
        onEdit={onEdit}
        onCreatePack={noop}
        onClonePack={noop}
        onRenamePack={noop}
        onDeletePack={noop}
      />,
    );

    const me = screen.getByRole('region', { name: /^me$/i });
    await user.click(within(me).getByRole('button', { name: /edit/i }));

    expect(onEdit).toHaveBeenCalledWith('me');
  });
});

describe('VaultReview — Your packs manager', () => {
  it('lists all pack labels and marks the active one', () => {
    const h = packHandlers();
    render(
      <VaultReview vault={makeTwoPackVault()} onEdit={vi.fn()} {...h} />,
    );

    const section = screen.getByRole('region', { name: /your packs/i });
    const everyday = within(section).getByRole('listitem', { name: /everyday/i });
    const work = within(section).getByRole('listitem', { name: /work/i });
    expect(everyday).toBeInTheDocument();
    expect(work).toBeInTheDocument();
    // The active pack (Everyday) is marked as active.
    expect(everyday).toHaveTextContent(/active/i);
    expect(work).not.toHaveTextContent(/active/i);
  });

  it('New pack: typing a label + clicking calls onCreatePack with the label', async () => {
    const user = userEvent.setup();
    const h = packHandlers();
    render(<VaultReview vault={makeVault()} onEdit={vi.fn()} {...h} />);

    const section = screen.getByRole('region', { name: /your packs/i });
    await user.type(
      within(section).getByLabelText(/new pack name/i),
      'Travel',
    );
    await user.click(within(section).getByRole('button', { name: /add pack/i }));

    expect(h.onCreatePack).toHaveBeenCalledWith('Travel');
  });

  it('Duplicate calls onClonePack with the pack id', async () => {
    const user = userEvent.setup();
    const h = packHandlers();
    render(<VaultReview vault={makeTwoPackVault()} onEdit={vi.fn()} {...h} />);

    const section = screen.getByRole('region', { name: /your packs/i });
    const work = within(section).getByRole('listitem', { name: /work/i });
    await user.click(within(work).getByRole('button', { name: /duplicate/i }));

    expect(h.onClonePack).toHaveBeenCalledWith('pack-2');
  });

  it('Rename calls onRenamePack with the id and new label', async () => {
    const user = userEvent.setup();
    const h = packHandlers();
    render(<VaultReview vault={makeTwoPackVault()} onEdit={vi.fn()} {...h} />);

    const section = screen.getByRole('region', { name: /your packs/i });
    const work = within(section).getByRole('listitem', { name: /work/i });
    const input = within(work).getByLabelText(/rename pack/i);
    await user.clear(input);
    await user.type(input, 'Career');
    await user.click(within(work).getByRole('button', { name: /save name/i }));

    expect(h.onRenamePack).toHaveBeenCalledWith('pack-2', 'Career');
  });

  it('Delete calls onDeletePack with the pack id', async () => {
    const user = userEvent.setup();
    const h = packHandlers();
    render(<VaultReview vault={makeTwoPackVault()} onEdit={vi.fn()} {...h} />);

    const section = screen.getByRole('region', { name: /your packs/i });
    const work = within(section).getByRole('listitem', { name: /work/i });
    await user.click(within(work).getByRole('button', { name: /delete/i }));

    expect(h.onDeletePack).toHaveBeenCalledWith('pack-2');
  });

  it('disables the Delete control when only one pack exists', () => {
    const h = packHandlers();
    render(<VaultReview vault={makeVault()} onEdit={vi.fn()} {...h} />);

    const section = screen.getByRole('region', { name: /your packs/i });
    const del = within(section).queryByRole('button', { name: /delete/i });
    // Either absent or present-but-disabled — never clickable.
    if (del) expect(del).toBeDisabled();
    else expect(del).not.toBeInTheDocument();
  });
});
