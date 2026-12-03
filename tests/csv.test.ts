import { describe, expect, it } from 'vitest';
import { num, parseCsv } from '../functions/lib/csv';

describe('CSV parsing', () => {
  it('handles quoted fields, escaped quotes, commas, newlines, CRLF, and BOM', () => {
    expect(
      parseCsv(
        '\uFEFFname,note\r\n"Faerie","a,b"\r\n"Seraph","say ""hi"""\r\n"Lamia","line 1\nline 2"\n'
      )
    ).toEqual([
      ['name', 'note'],
      ['Faerie', 'a,b'],
      ['Seraph', 'say "hi"'],
      ['Lamia', 'line 1\nline 2'],
    ]);
  });

  it('returns no rows for empty input', () => {
    expect(parseCsv('')).toEqual([]);
  });

  it('parses numbers without treating missing values as NaN', () => {
    expect(num('1,234')).toBe(1234);
    expect(num('42%')).toBe(42);
    expect(num('')).toBe(0);
    expect(num('nope')).toBe(0);
    expect(Number.isFinite(num('-2.5'))).toBe(true);
  });
});
