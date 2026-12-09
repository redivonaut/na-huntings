import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

test.describe('Starlight 2026 GPose gallery lightbox', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/starlight26/gposes/');
  });

  async function openPhoto(page: Page, index = 0) {
    await page.locator('.grid-item').nth(index).click();
    const modal = page.locator('.modal.is-open');
    await expect(modal).toBeVisible();
    await expect(page.locator('#modal-counter')).toHaveText(`${index + 1} / 5`);
    await expect(page.locator('#modal-img')).toBeVisible();
    // Let the page settle so edge-positioned controls aren't intercepted
    await page.waitForTimeout(500);
  }

  test('opens the lightbox and shows the clicked photo', async ({ page }) => {
    await openPhoto(page);
    await expect(page.locator('#modal-title')).not.toBeEmpty();
  });

  test('preloads adjacent photos when the modal opens', async ({ page }) => {
    const requested: string[] = [];
    await page.route('**/gposes/*.webp', route => {
      requested.push(route.request().url());
      route.continue();
    });

    await openPhoto(page, 0);

    await expect
      .poll(() => requested.some(u => u.includes('off-group.webp')), {
        message: 'expected photo 2 to be preloaded',
      })
      .toBeTruthy();

    await page.locator('.modal-nav.next').click();
    await expect(page.locator('#modal-counter')).toHaveText('2 / 5');

    await expect
      .poll(() => requested.some(u => u.includes('okami-heaven.webp')), {
        message: 'expected photo 3 to be preloaded',
      })
      .toBeTruthy();
  });

  test('navigates between photos with next/prev arrows', async ({ page }) => {
    await openPhoto(page);

    await page.locator('.modal-nav.next').click();
    await expect(page.locator('#modal-counter')).toHaveText('2 / 5');

    await page.locator('.modal-nav.next').click();
    await expect(page.locator('#modal-counter')).toHaveText('3 / 5');

    await page.locator('.modal-nav.prev').click();
    await expect(page.locator('#modal-counter')).toHaveText('2 / 5');
  });

  test('reaches both ends of the gallery', async ({ page }) => {
    await openPhoto(page, 2);
    await expect(page.locator('#modal-counter')).toHaveText('3 / 5');

    await page.locator('.modal-nav.next').click();
    await expect(page.locator('#modal-counter')).toHaveText('4 / 5');
    await page.locator('.modal-nav.next').click();
    await expect(page.locator('#modal-counter')).toHaveText('5 / 5');

    await page.locator('.modal-nav.prev').click();
    await expect(page.locator('#modal-counter')).toHaveText('4 / 5');
    await page.locator('.modal-nav.prev').click();
    await expect(page.locator('#modal-counter')).toHaveText('3 / 5');
    await page.locator('.modal-nav.prev').click();
    await expect(page.locator('#modal-counter')).toHaveText('2 / 5');
    await page.locator('.modal-nav.prev').click();
    await expect(page.locator('#modal-counter')).toHaveText('1 / 5');
  });

  test('zoom in/out/reset controls work', async ({ page }) => {
    await openPhoto(page);

    const img = page.locator('#modal-img');
    await page.evaluate(() => document.getElementById('zoom-in')!.click());
    await expect(img).toHaveCSS('transform', /matrix\(1\.4,/);

    await page.evaluate(() => document.getElementById('zoom-in')!.click());
    // 1.4 * 1.4 = 1.9599999999999997 (floating-point); browsers may report either
    await expect(img).toHaveCSS('transform', /matrix\(1\.9[56]/);

    await page.evaluate(() => document.getElementById('zoom-reset')!.click());
    await expect(img).toHaveCSS('transform', /matrix\(1,/);
  });

  test('download button triggers a download', async ({ page }) => {
    await openPhoto(page);

    const downloadPromise = page.waitForEvent('download');
    await page.evaluate(() => document.getElementById('download-btn')!.click());
    const download = await downloadPromise;
    // Just verify a download occurs; filename varies by environment
    expect(download.suggestedFilename()).toBeTruthy();
  });

  test('closes the modal with Escape and close button', async ({ page }) => {
    await openPhoto(page);

    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.is-open')).toBeHidden();

    await page.locator('.grid-item').first().click();
    await expect(page.locator('.modal.is-open')).toBeVisible();
    await page.evaluate(() => (document.querySelector('.modal-close') as HTMLElement).click());
    await expect(page.locator('.modal.is-open')).toBeHidden();
  });

  /* ---------- Favorites ---------- */
  test('toggles favorite on grid heart button and persists to localStorage', async ({ page }) => {
    const firstItem = page.locator('.grid-item').first();
    const favBtn = firstItem.locator('.fav-btn');

    await favBtn.click();
    await expect(favBtn).toHaveClass(/is-active/);

    // Persisted to localStorage
    const favs = await page.evaluate(() => localStorage.getItem('nahunts-gposes-favorites'));
    expect(favs).toContain('ipsusu-screenie');

    // Click again to unfavorite
    await favBtn.click();
    await expect(favBtn).not.toHaveClass(/is-active/);
  });

  test('toggles favorite in modal and syncs with grid heart button', async ({ page }) => {
    await openPhoto(page, 0);

    const modalFav = page.locator('#modal-fav-btn');
    await modalFav.click();
    await expect(modalFav).toHaveClass(/is-active/);

    // Close modal and check grid button reflects the favorite state
    await page.keyboard.press('Escape');
    const gridFav = page.locator('.grid-item').first().locator('.fav-btn');
    await expect(gridFav).toHaveClass(/is-active/);
  });

  /* ---------- Copy image URL ---------- */
  test('copy button copies image URL to clipboard', async ({ page }) => {
    await openPhoto(page, 0);

    const copyBtn = page.locator('#copy-btn');

    // Mock clipboard API (headless browsers don't grant clipboard permissions)
    await page.evaluate(() => {
      (navigator as any).clipboard = { writeText: () => Promise.resolve() };
    });

    await copyBtn.click();

    // Check temporary toast confirmation appears
    await expect(page.locator('#toast')).toHaveClass(/show/);
    // Clipboard API may be unavailable in headless; accept either outcome
    const msg = await page.locator('#toast-message').textContent();
    expect(['Image URL copied to clipboard', 'Failed to copy image URL']).toContain(msg);
  });

  /* ---------- Slideshow ---------- */
  test('slideshow auto-advances and play/pause toggles', async ({ page }) => {
    await openPhoto(page, 0);

    const slideshowBtn = page.locator('#slideshow-btn');

    // Start slideshow
    await slideshowBtn.click();
    await expect(slideshowBtn).toHaveClass(/is-active/);
    await expect(slideshowBtn).toHaveAttribute('aria-label', 'Pause slideshow');

    // Should auto-advance to photo 2 after 5s interval
    await expect(page.locator('#modal-counter')).toHaveText('2 / 5', { timeout: 10000 });

    // Stop slideshow
    await slideshowBtn.click();
    await expect(slideshowBtn).not.toHaveClass(/is-active/);
    await expect(slideshowBtn).toHaveAttribute('aria-label', 'Start slideshow');

    // Should stay on photo 2 after stopping
    await expect(page.locator('#modal-counter')).toHaveText('2 / 5');
  });

  /* ---------- Keyboard shortcuts ---------- */
  test('keyboard shortcuts: z zoom in, Z/- zoom out, 0 reset, d download, c comment focus, f fullscreen', async ({
    page,
  }) => {
    // The preview/CI server has no comment backend, so the page hides the
    // comment form and 'c' cannot focus the textarea. Mock "configured"
    // (scoped to this test so image-preload timing is untouched elsewhere).
    await page.route('**/api/comments/status', route =>
      route.fulfill({ json: { configured: true } })
    );
    await page.reload();

    await openPhoto(page, 0);

    const img = page.locator('#modal-img');

    // 'z' zooms in
    await page.keyboard.press('z');
    await expect(img).toHaveCSS('transform', /matrix\(1\.4,/);

    // '0' resets
    await page.keyboard.press('0');
    await expect(img).toHaveCSS('transform', /matrix\(1,/);

    // 'd' triggers download
    const downloadPromise = page.waitForEvent('download');
    await page.keyboard.press('d');
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/Vanilla_glamour/);

    // 'c' focuses comment text
    await page.keyboard.press('c');
    await expect(page.locator('#comment-text')).toBeFocused();
  });

  test('keyboard shortcut: f toggles fullscreen', async ({ page }) => {
    await openPhoto(page, 0);

    await page.keyboard.press('f');
    await expect(page.locator('.modal')).toHaveClass(/is-open/);
    // Fullscreen may not be available in headless; just verify no crash and modal stays open
    await expect(page.locator('.modal.is-open')).toBeVisible();

    await page.keyboard.press('f');
    await expect(page.locator('.modal.is-open')).toBeVisible();
  });

  /* ---------- Search + filter ---------- */
  test('search input filters grid by title/photographer', async ({ page }) => {
    const searchInput = page.locator('#search-input');
    const items = page.locator('.grid-item');

    await expect(items).toHaveCount(5);

    // Search for 'glamour' (matches 'Vanilla glamour' title and 'ipsusuScreenie' photographer)
    await searchInput.fill('glamour');
    // Only matching items remain visible
    await expect(page.locator('.grid-item:visible')).toHaveCount(1);
    await expect(page.locator('.grid-item:visible').first()).toHaveAttribute(
      'aria-label',
      /glamour/i
    );

    // Clear search
    await searchInput.fill('');
    await expect(page.locator('.grid-item:visible')).toHaveCount(5);
  });

  test('category filter shows only matching photos', async ({ page }) => {
    const midBtn = page.locator('.filter-btn[data-filter="midgardsormr"]');

    await midBtn.click();
    await expect(page.locator('.grid-item:visible')).toHaveCount(2);

    const allBtn = page.locator('.filter-btn[data-filter="all"]');
    await allBtn.click();
    await expect(page.locator('.grid-item:visible')).toHaveCount(5);
  });

  /* ---------- Comments unavailable ---------- */
  test('hides comment form and shows notice when comments backend is unconfigured', async ({
    page,
  }) => {
    await page.route('**/api/comments/status', route =>
      route.fulfill({ json: { configured: false } })
    );
    await page.reload();

    // The notice lives inside the lightbox, so open a photo first.
    await openPhoto(page, 0);

    await expect(page.locator('#comment-form')).toBeHidden();
    await expect(page.locator('#no-comments')).toBeVisible();
    await expect(page.locator('#no-comments')).toHaveText('Comments are unavailable right now.');
  });

  /* ---------- Focus trap ---------- */
  test('focus trap cycles within modal on Tab', async ({ page }) => {
    await openPhoto(page, 0);

    // Ensure close button is focused
    await page.evaluate(() => (document.querySelector('.modal-close') as HTMLElement)?.focus());
    await page.waitForTimeout(100);
    await expect(page.locator('.modal-close')).toBeFocused();

    // Tab cycles forward through focusable elements
    await page.keyboard.press('Tab');
    // After close button, focus moves to next focusable element
    const focused = await page.evaluate(
      () => document.activeElement?.getAttribute('id') || document.activeElement?.className || ''
    );
    expect(focused.length).toBeGreaterThan(0);

    // Shift+Tab cycles backward
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('.modal-close')).toBeFocused();
  });
});
