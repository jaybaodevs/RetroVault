import { describe, expect, it } from 'vitest';
import { getAuthFailureKind } from './authErrors';

describe('getAuthFailureKind', () => {
  it('keeps credential failures generic', () => expect(getAuthFailureKind(new Error('Invalid login credentials'), true)).toBe('credentials'));
  it('classifies fetch errors as connection issues even when browser reports online', () => expect(getAuthFailureKind(new TypeError('Failed to fetch'), true)).toBe('connection'));
  it('prefers offline status over a stale credential response', () => expect(getAuthFailureKind(new Error('Invalid credentials'), false)).toBe('connection'));
  it('classifies service errors separately', () => expect(getAuthFailureKind(new Error('Internal server error'), true)).toBe('service'));
});
