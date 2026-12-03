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
});
