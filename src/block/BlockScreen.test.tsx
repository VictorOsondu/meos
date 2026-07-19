import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { BlockScreen } from './BlockScreen';
import { generateContextBlock } from '../vault/generateContextBlock';
import type { BlockOptions, Vault } from '../vault/types';

function makeVault(overrides: Partial<Vault> = {}): Vault {
  return {
    name: 'Maria',
    doing: 'I keep books for small shops.',
    people: [{ name: 'Tom', who: 'husband' }],
    workingOn: 'Grow to ten clients.',
    styles: ['short-direct'],
    updatedAt: 0,
    ...overrides,
  };
}

// Controlled harness: holds the options state BlockScreen now expects as props.
function Harness({ vault }: { vault: Vault }) {
  const [options, setOptions] = useState<BlockOptions>({
    voice: 'first-person',
    length: 'standard',
  });
  return (
    <BlockScreen vault={vault} options={options} onOptionsChange={setOptions} />
  );
}

function block() {
  return screen.getByLabelText(/context block/i);
}

describe('BlockScreen', () => {
  it('renders the generated block text containing the vault name', () => {
    render(<Harness vault={makeVault()} />);
    expect((block() as HTMLTextAreaElement).value).toContain('Maria');
  });

  it('warns before the 1500-char ChatGPT limit is reached, not after', () => {
    const vault = makeVault({ doing: 'x'.repeat(1260) });
    const len = generateContextBlock(vault, {
      voice: 'first-person',
      length: 'standard',
    }).length;
    // Sanity: the block sits between the warning threshold and the hard limit.
    expect(len).toBeGreaterThan(1400);
    expect(len).toBeLessThanOrEqual(1500);

    render(<Harness vault={vault} />);
    expect(screen.getByText(/try\s+compact/i)).toBeInTheDocument();
  });

  it('switching length to Compact changes the rendered text', async () => {
    const user = userEvent.setup();
    const vault = makeVault();
    render(<Harness vault={vault} />);

    const before = (block() as HTMLTextAreaElement).value;
    expect(before).toContain('MY PEOPLE');

    await user.click(screen.getByRole('button', { name: /compact/i }));

    const after = (block() as HTMLTextAreaElement).value;
    expect(after).not.toBe(before);
    expect(after).not.toContain('MY PEOPLE');
  });

  it('switching voice to third-person shows "The user is" in the text', async () => {
    const user = userEvent.setup();
    render(<Harness vault={makeVault()} />);

    expect((block() as HTMLTextAreaElement).value).not.toContain('The user is');

    await user.click(screen.getByRole('button', { name: /written about me/i }));

    expect((block() as HTMLTextAreaElement).value).toContain('The user is');
  });

  it('reflects current options live in the block text', () => {
    const vault = makeVault();
    render(<Harness vault={vault} />);
    expect((block() as HTMLTextAreaElement).value).toBe(
      generateContextBlock(vault, { voice: 'first-person', length: 'standard' }),
    );
  });

  it('copies current block text to clipboard and shows "Copied!"', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(<Harness vault={makeVault()} />);

    await user.click(screen.getByRole('button', { name: /copy/i }));

    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('Maria') as unknown as string,
    );
    expect(await screen.findByText(/copied!/i)).toBeInTheDocument();
  });

  it('shows a live character count', () => {
    render(<Harness vault={makeVault()} />);
    const len = generateContextBlock(makeVault(), {
      voice: 'first-person',
      length: 'standard',
    }).length;
    expect(screen.getByText(new RegExp(`${len}`))).toBeInTheDocument();
  });
});
