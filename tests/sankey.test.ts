// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { drawSankey } from '../src/scripts/sankey';
import { FALLBACK_STATS, type Stats } from '../src/data/stats';

describe('Sankey diagram', () => {
  it('renders an SVG with accessible focusable bands and labels', () => {
    const container = document.createElement('div');
    drawSankey(container, FALLBACK_STATS);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('role')).toBe('list');
    expect(svg?.getAttribute('aria-label')).toContain('Sankey diagram');
    expect(container.querySelectorAll('[tabindex="0"]').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[aria-label]').length).toBeGreaterThan(1);
    expect(container.querySelector('.sankey-head')?.textContent).toBe('NETWORK');
  });

  it('does not throw for empty or unknown data', () => {
    const container = document.createElement('div');
    const empty: Stats = {
      totalRelayers: 0,
      coveredWorlds: 0,
      activeDataCenters: 0,
      byDc: [],
      worlds: [],
    };
    expect(() => drawSankey(container, empty)).not.toThrow();
    expect(container.querySelector('svg')).toBeTruthy();

    const unknown: Stats = {
      totalRelayers: 1,
      coveredWorlds: 1,
      activeDataCenters: 1,
      byDc: [],
      worlds: [{ dc: 'Unknown', world: 'Mystery', relayers: 1, percentDc: 100, percentTotal: 100 }],
    };
    expect(() => drawSankey(container, unknown)).not.toThrow();
  });
});
