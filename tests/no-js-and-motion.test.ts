import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');

describe('no-JS and reduced-motion safeguards', () => {
  it('keeps reveal content visible without JS and only enables reveal enhancement in features', () => {
    const css = read('src/styles/global.css');
    expect(css).toContain('.reveal {');
    expect(css).toContain('opacity: 1');
    expect(css).toContain('transform: none');
    expect(css).toContain('.js-reveal .reveal');
    expect(read('src/layouts/BaseLayout.astro')).toContain('<noscript');
    // Check reveals module for js-reveal class addition
    expect(read('src/scripts/features/reveals.ts')).toContain("root.classList.add('js-reveal')");
  });

  it('provides no-JS alternatives for JS-only sections', () => {
    expect(read('src/components/ChatCard.astro')).toContain('<noscript');
    expect(read('src/components/CoverageSankey.astro')).toContain('<noscript');
    expect(read('src/components/StatsSection.astro')).toContain('<noscript');
    expect(read('src/pages/relayers.astro')).toContain('<noscript');
    expect(read('src/layouts/BaseLayout.astro')).toContain('.js-only {');
    expect(read('src/layouts/BaseLayout.astro')).toContain('display: none !important');
  });

  it('disables CSS animation/transition and respects live reduced-motion changes in JS', () => {
    const css = read('src/styles/global.css');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('animation: none !important');
    expect(css).toContain('transition: none !important');
    expect(css).toContain('scroll-behavior: auto !important');

    // Check multiple feature modules for reduced-motion handling
    const theme = read('src/scripts/features/theme.ts');
    const chat = read('src/scripts/features/chat.ts');
    const stats = read('src/scripts/features/stats.ts');
    const directory = read('src/scripts/features/directory.ts');
    const reveals = read('src/scripts/features/reveals.ts');
    const marquee = read('src/scripts/features/marquee.ts');

    // At least one module should have the matchMedia listener
    const hasMatchMedia = [theme, chat, stats, directory, reveals, marquee].some(
      js => js.includes('matchMedia') && js.includes('prefers-reduced-motion')
    );
    expect(hasMatchMedia).toBe(true);

    // At least one module should have addEventListener for change
    const hasChangeListener = [theme, chat, stats, directory, reveals, marquee].some(js =>
      js.includes("addEventListener('change'")
    );
    expect(hasChangeListener).toBe(true);

    // At least one module should have motionListeners pattern
    const hasMotionListeners = [theme, chat, stats, directory, reveals, marquee].some(js =>
      js.includes('motionListeners')
    );
    expect(hasMotionListeners).toBe(true);

    // At least one module should have stopTicking pattern
    const hasStopTicking = [theme, chat, stats, directory, reveals, marquee].some(js =>
      js.includes('stopTicking')
    );
    expect(hasStopTicking).toBe(true);
  });
});
