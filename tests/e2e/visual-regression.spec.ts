/* Visual regression tests for charts and diagrams. */
import { expect, test } from '@playwright/test';

test.describe('Visual regression', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for live data to load on home page
    await page.waitForSelector('#stat-total:not(:empty)', { timeout: 10000 });
    await page.waitForTimeout(500); // Let animations settle
  });

  test('Statistics section — donut chart', async ({ page }) => {
    const donut = page.locator('#donut');
    await expect(donut).toHaveScreenshot('donut-chart.png', {
      threshold: 0.2,
      maxDiffPixels: 100,
    });
  });

  test('Statistics section — leaderboard', async ({ page }) => {
    const leaderboard = page.locator('.leaderboard');
    await expect(leaderboard).toHaveScreenshot('leaderboard.png', {
      threshold: 0.1,
      maxDiffPixels: 50,
    });
  });

  test('Statistics section — DC cards', async ({ page }) => {
    const cards = page.locator('#dc-cards');
    await expect(cards).toHaveScreenshot('dc-cards.png', {
      threshold: 0.2,
      maxDiffPixels: 100,
    });
  });

  test('Network diagram', async ({ page }) => {
    await page.goto('/');
    const diagram = page.locator('#network-diagram');
    await expect(diagram).toHaveScreenshot('network-diagram.png', {
      threshold: 0.3,
      maxDiffPixels: 200,
    });
  });

  test('Sankey diagram', async ({ page }) => {
    const sankey = page.locator('#coverage-sankey');
    await expect(sankey).toHaveScreenshot('sankey-diagram.png', {
      threshold: 0.3,
      maxDiffPixels: 200,
    });
  });

  test('Relayer directory table', async ({ page }) => {
    await page.goto('/relayers/');
    await page.waitForSelector('#relayer-tbody tr:not(.empty-state)', { timeout: 10000 });
    const table = page.locator('.relayer-table');
    await expect(table).toHaveScreenshot('relayer-directory.png', {
      threshold: 0.2,
      maxDiffPixels: 100,
    });
  });

  test('Home page hero', async ({ page }) => {
    const hero = page.locator('.hero');
    await expect(hero).toHaveScreenshot('hero.png', {
      threshold: 0.3,
      maxDiffPixels: 500,
    });
  });
});
