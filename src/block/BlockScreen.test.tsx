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
}: {
  identity?: Identity;
  pack?: Pack;
}) {
  const [options, setOptions] = useState<BlockOptions>({
    voice: 'first-person',
    length: 'standard',
  });
  return (
    <BlockScreen
      identity={identity}
      pack={pack}
      options={options}
      onOptionsChange={setOptions}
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
});
