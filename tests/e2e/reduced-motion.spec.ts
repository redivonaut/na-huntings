import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
});

test('reduced motion disables animations, transitions, smooth scrolling, and marquee cloning', async ({
  page,
}) => {
  await expect(page.locator('.link.in').first()).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.link.in').first()).toHaveCSS('animation-iteration-count', '1');
  await expect(page.locator('.chat-card').first()).toHaveCSS('transition-duration', '0s');
  await expect(page.locator('.reveal').first()).toHaveCSS('opacity', '1');
  await expect(page.locator('.world-run.is-clone')).toHaveCount(0);
  await expect(page.locator('.world-track')).not.toHaveClass(/is-animating/);
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
});

test('reduced-motion changes after load are honored', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.world-track')).toHaveClass(/is-animating/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.world-run.is-clone')).toHaveCount(0);
  await expect(page.locator('.world-track')).not.toHaveClass(/is-animating/);
});
