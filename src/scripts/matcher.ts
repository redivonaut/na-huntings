export interface Matcher {
  test: (r: { name: string; world: string; dc: string }) => boolean;
  invalid: boolean;
}

// Plain text is a case-insensitive substring over name, world and DC.
// `/pattern/flags` is treated as a regular expression.
export function makeMatcher(query: string): Matcher {
  const q = query.trim();
  if (q.length > 1 && q.startsWith('/')) {
    const end = q.lastIndexOf('/');
    if (end > 0) {
      try {
        const re = new RegExp(q.slice(1, end), q.slice(end + 1).replace(/[^imsu]/g, ''));
        return { test: r => re.test(`${r.name} ${r.world} ${r.dc}`), invalid: false };
      } catch {
        return { test: () => false, invalid: true };
      }
    }
  }
  const lower = q.toLowerCase();
  return {
    test: r =>
      !lower ||
      r.name.toLowerCase().includes(lower) ||
      r.world.toLowerCase().includes(lower) ||
      r.dc.toLowerCase().includes(lower),
    invalid: false,
  };
}
