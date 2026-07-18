import { describe, it, expect, vi, afterEach } from 'vitest';
import { copyToClipboard } from './copyToClipboard';

afterEach(() => {
  vi.restoreAllMocks();
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: undefined,
  });
  // jsdom doesn't implement execCommand; remove any stub we added.
  delete (document as unknown as { execCommand?: unknown }).execCommand;
});

function setClipboard(writeText: unknown) {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: writeText ? { writeText } : undefined,
  });
}

// jsdom has no document.execCommand, so define it directly rather than spy on it.
function setExecCommand(result: boolean) {
  const fn = vi.fn().mockReturnValue(result);
  (document as unknown as { execCommand: unknown }).execCommand = fn;
  return fn;
}

describe('copyToClipboard', () => {
  it('uses the async clipboard API when it succeeds', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    const ok = await copyToClipboard('hello');
    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('falls back to execCommand when the clipboard API rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('NotAllowedError'));
    setClipboard(writeText);
    const exec = setExecCommand(true);
    const ok = await copyToClipboard('hello');
    expect(ok).toBe(true);
    expect(exec).toHaveBeenCalledWith('copy');
  });

  it('falls back to execCommand when the clipboard API is absent', async () => {
    setClipboard(undefined);
    const exec = setExecCommand(true);
    const ok = await copyToClipboard('hello');
    expect(ok).toBe(true);
    expect(exec).toHaveBeenCalled();
  });

  it('returns false when both paths fail', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    setClipboard(writeText);
    setExecCommand(false);
    const ok = await copyToClipboard('hello');
    expect(ok).toBe(false);
  });
});
