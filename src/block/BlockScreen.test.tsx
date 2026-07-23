import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { BlockScreen } from './BlockScreen';
import { generateContextBlock } from '../vault/generateContextBlock';
import type { BlockOptions, Identity, Pack } from '../vault/types';

function makeIdentity(overrides: Partial<Identity> = {}): Identity {
  return {
    name: 'Maria',
    doing: 'I keep books for small shops.',
    styles: ['short-direct'],
    ...overrides,
  };
}

function makePack(overrides: Partial<Pack> = {}): Pack {
  return {
    id: 'pack-1',
    label: 'Everyday',
    people: [{ name: 'Tom', who: 'husband' }],
    workingOn: 'Grow to ten clients.',
    include: { name: true, doing: true, howToHelp: true },
    updatedAt: 0,
    reviewedAt: 0,
    ...overrides,
  };
}

// Controlled harness: holds the options state BlockScreen now expects as props.
function Harness({
  identity = makeIdentity(),
  pack = makePack(),
  packs,
  now = 0,
  onSwitchPack = () => {},
  onMarkReviewed = () => {},
  onToggleInclude = () => {},
}: {
  identity?: Identity;
  pack?: Pack;
  packs?: Pack[];
  now?: number;
  onSwitchPack?: (id: string) => void;
  onMarkReviewed?: (id: string) => void;
  onToggleInclude?: (id: string, key: 'name' | 'doing' | 'howToHelp') => void;
}) {
  const [options, setOptions] = useState<BlockOptions>({
    voice: 'first-person',
    length: 'standard',
  });
  return (
    <BlockScreen
      identity={identity}
      pack={pack}
      packs={packs ?? [pack]}
      now={now}
      options={options}
      onOptionsChange={setOptions}
      onSwitchPack={onSwitchPack}
      onMarkReviewed={onMarkReviewed}
      onToggleInclude={onToggleInclude}
    />
  );
}

function block() {
  return screen.getByLabelText(/context block/i);
}

describe('BlockScreen', () => {
  it('renders the generated block text containing the vault name', () => {
    render(<Harness />);
    expect((block() as HTMLTextAreaElement).value).toContain('Maria');
  });

  it('warns before the 1500-char ChatGPT limit is reached, not after', () => {
    const identity = makeIdentity({ doing: 'x'.repeat(1260) });
    const pack = makePack();
    const len = generateContextBlock(identity, pack, {
      voice: 'first-person',
      length: 'standard',
    }).length;
    // Sanity: the block sits between the warning threshold and the hard limit.
    expect(len).toBeGreaterThan(1400);
    expect(len).toBeLessThanOrEqual(1500);

    render(<Harness identity={identity} pack={pack} />);
    expect(screen.getByText(/try\s+compact/i)).toBeInTheDocument();
  });

  it('switching length to Compact changes the rendered text', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const before = (block() as HTMLTextAreaElement).value;
    expect(before).toContain('MY PEOPLE');

    await user.click(screen.getByRole('button', { name: /compact/i }));

    const after = (block() as HTMLTextAreaElement).value;
    expect(after).not.toBe(before);
    expect(after).not.toContain('MY PEOPLE');
  });

  it('switching voice to third-person shows "The user is" in the text', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect((block() as HTMLTextAreaElement).value).not.toContain('The user is');

    await user.click(screen.getByRole('button', { name: /written about me/i }));

    expect((block() as HTMLTextAreaElement).value).toContain('The user is');
  });

  it('reflects current options live in the block text', () => {
    const identity = makeIdentity();
    const pack = makePack();
    render(<Harness identity={identity} pack={pack} />);
    expect((block() as HTMLTextAreaElement).value).toBe(
      generateContextBlock(identity, pack, {
        voice: 'first-person',
        length: 'standard',
      }),
    );
  });

  it('copies current block text to clipboard and shows "Copied!"', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: /copy/i }));

    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('Maria') as unknown as string,
    );
    expect(await screen.findByText(/copied!/i)).toBeInTheDocument();
  });

  it('shows a live character count', () => {
    render(<Harness />);
    const len = generateContextBlock(makeIdentity(), makePack(), {
      voice: 'first-person',
      length: 'standard',
    }).length;
    expect(screen.getByText(new RegExp(`${len}`))).toBeInTheDocument();
  });

  it('lists all packs in a switcher and calls onSwitchPack when another is chosen', async () => {
    const user = userEvent.setup();
    const onSwitchPack = vi.fn();
    const packA = makePack({ id: 'pack-1', label: 'Everyday' });
    const packB = makePack({ id: 'pack-2', label: 'Work' });
    render(
      <Harness pack={packA} packs={[packA, packB]} onSwitchPack={onSwitchPack} />,
    );

    const switcher = screen.getByLabelText(/which context/i) as HTMLSelectElement;
    expect(switcher.value).toBe('pack-1');
    expect(
      screen.getByRole('option', { name: 'Everyday' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Work' })).toBeInTheDocument();

    await user.selectOptions(switcher, 'pack-2');
    expect(onSwitchPack).toHaveBeenCalledWith('pack-2');
  });

  it('shows "Last reviewed …" and calls onMarkReviewed when the button is clicked', async () => {
    const user = userEvent.setup();
    const onMarkReviewed = vi.fn();
    const DAY = 24 * 60 * 60 * 1000;
    const pack = makePack({ id: 'pack-1', reviewedAt: 0 });
    render(
      <Harness pack={pack} now={3 * DAY} onMarkReviewed={onMarkReviewed} />,
    );

    expect(screen.getByText(/last reviewed 3 days ago/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /mark reviewed/i }));
    expect(onMarkReviewed).toHaveBeenCalledWith('pack-1');
  });

  it('renders three include checkboxes reflecting pack.include and toggles call onToggleInclude', async () => {
    const user = userEvent.setup();
    const onToggleInclude = vi.fn();
    const pack = makePack({
      id: 'pack-1',
      include: { name: true, doing: false, howToHelp: true },
    });
    render(<Harness pack={pack} onToggleInclude={onToggleInclude} />);

    const nameBox = screen.getByRole('checkbox', { name: /your name/i });
    const doingBox = screen.getByRole('checkbox', { name: /what you do/i });
    const helpBox = screen.getByRole('checkbox', { name: /how to help you/i });
    expect(nameBox).toBeChecked();
    expect(doingBox).not.toBeChecked();
    expect(helpBox).toBeChecked();

    await user.click(doingBox);
    expect(onToggleInclude).toHaveBeenCalledWith('pack-1', 'doing');
  });

  it('block text reflects include flags: omits ABOUT ME when name+doing are off', () => {
    const off = makePack({ include: { name: false, doing: false, howToHelp: true } });
    const { rerender } = render(<Harness pack={off} />);
    expect((block() as HTMLTextAreaElement).value).not.toContain('ABOUT ME');

    const on = makePack({ include: { name: true, doing: true, howToHelp: true } });
    rerender(<Harness pack={on} />);
    expect((block() as HTMLTextAreaElement).value).toContain('ABOUT ME');
  });
});
