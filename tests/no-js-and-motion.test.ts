import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');

describe('no-JS and reduced-motion safeguards', () => {
  it('keeps reveal content visible without JS and only enables reveal enhancement in site.ts', () => {
    const css = read('src/styles/global.css');
    expect(css).toContain('.reveal { opacity: 1; transform: none; }');
    expect(css).toContain('.js-reveal .reveal');
    expect(read('src/layouts/BaseLayout.astro')).toContain('<noscript>');
    expect(read('src/scripts/site.ts')).toContain("root.classList.add('js-reveal')");
  });

  it('provides no-JS alternatives for JS-only sections', () => {
    expect(read('src/components/ChatCard.astro')).toContain('<noscript>');
    expect(read('src/components/CoverageSankey.astro')).toContain('<noscript>');
    expect(read('src/components/StatsSection.astro')).toContain('<noscript>');
    expect(read('src/pages/relayers.astro')).toContain('<noscript>');
    expect(read('src/layouts/BaseLayout.astro')).toContain('.js-only{display:none!important}');
  });

  it('disables CSS animation/transition and respects live reduced-motion changes in JS', () => {
    const css = read('src/styles/global.css');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('animation: none !important');
    expect(css).toContain('transition: none !important');
    expect(css).toContain('scroll-behavior: auto !important');
    const js = read('src/scripts/site.ts');
    expect(js).toContain("matchMedia('(prefers-reduced-motion: reduce)')");
    expect(js).toContain("addEventListener('change'");
    expect(js).toContain('motionListeners');
    expect(js).toContain('stopTicking');
  });
});
