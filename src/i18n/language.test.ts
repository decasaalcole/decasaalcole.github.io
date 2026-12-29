import { afterEach, describe, expect, it, vi } from 'vitest';
import { getInitialLanguage } from './language';

afterEach(() => vi.unstubAllGlobals());

const openWith = (languages: string[], saved: string | null = null) => {
  vi.stubGlobal('navigator', { languages });
  vi.stubGlobal('localStorage', { getItem: () => saved });
  return getInitialLanguage();
};

describe('getInitialLanguage', () => {
  it('uses the first language of the browser that the web has', () => {
    expect(openWith(['ca-ES', 'es'])).toBe('va');
    expect(openWith(['ca-valencia'])).toBe('va');
    expect(openWith(['fr', 'es', 'ca'])).toBe('es');
  });

  it('falls back to Castellano', () => {
    expect(openWith(['en-US'])).toBe('es');
  });

  it('prefers the language chosen in the header', () => {
    expect(openWith(['es'], 'va')).toBe('va');
    expect(openWith(['ca'], 'es')).toBe('es');
    expect(openWith(['ca'], 'other')).toBe('va');
  });

  it('works when the storage is blocked', () => {
    vi.stubGlobal('navigator', { languages: ['ca'] });
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
    });
    expect(getInitialLanguage()).toBe('va');
  });
});
