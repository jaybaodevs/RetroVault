import { describe, expect, it } from 'vitest';
import { normalizeUrl } from './url';

describe('normalizeUrl', () => {
  it('trims whitespace and normalizes host case and the default port', () => {
    expect(normalizeUrl('  HTTPS://EXAMPLE.COM:443/Recipe  ')).toBe('https://example.com/Recipe');
  });

  it('preserves query parameters and fragments', () => {
    expect(normalizeUrl('https://example.com/watch?v=123&t=30#notes')).toBe(
      'https://example.com/watch?v=123&t=30#notes',
    );
  });

  it('keeps meaningful fragments distinct during normalization', () => {
    expect(normalizeUrl('https://example.com/watch#first')).not.toBe(
      normalizeUrl('https://example.com/watch#second'),
    );
  });

  it('rejects URLs that have no scheme', () => {
    expect(() => normalizeUrl('example.com/recipe')).toThrow(/valid http or https URL/i);
  });

  it('rejects malformed URLs', () => {
    expect(() => normalizeUrl('https://')).toThrow(/valid http or https URL/i);
  });

  it('rejects non-http schemes', () => {
    expect(() => normalizeUrl('javascript:alert(1)')).toThrow(/only http and https/i);
  });
});
