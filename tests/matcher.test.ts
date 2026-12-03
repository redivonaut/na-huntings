import { describe, expect, it } from 'vitest';
import { makeMatcher } from '../src/scripts/matcher';

const relayer = { name: 'Aeryn', world: 'Faerie', dc: 'Aether' };

describe('directory matcher', () => {
  it('matches names, worlds, and data centers case-insensitively', () => {
    expect(makeMatcher('').test(relayer)).toBe(true);
    expect(makeMatcher('aeryn').test(relayer)).toBe(true);
    expect(makeMatcher('FAER').test(relayer)).toBe(true);
    expect(makeMatcher('aet').test(relayer)).toBe(true);
    expect(makeMatcher('crystal').test(relayer)).toBe(false);
  });

  it('supports slash-wrapped regular expressions and safe flags', () => {
    expect(makeMatcher('/^aeryn/i').test(relayer)).toBe(true);
    expect(makeMatcher('/siren|faerie/i').test(relayer)).toBe(true);
    expect(makeMatcher('/^faerie$/').test(relayer)).toBe(false);
    expect(makeMatcher('/Aeryn/g').test(relayer)).toBe(true);
  });

  it('reports invalid regular expressions without throwing', () => {
    const matcher = makeMatcher('/[/');
    expect(matcher.invalid).toBe(true);
    expect(matcher.test(relayer)).toBe(false);
  });
});
