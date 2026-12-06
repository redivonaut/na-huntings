import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('no-JS keeps content visible and reveals JS-only fallbacks', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'NA Hunts Relay Network', level: 1 })
  ).toBeVisible();
  await expect(page.locator('.reveal').first()).toHaveCSS('opacity', '1');
  await expect(page.locator('html')).not.toHaveClass(/js-reveal/);
  await expect(page.locator('noscript').first()).not.toBeEmpty();

  // Statistics fallback must render as real markup, not literal tags:
  // the shared render helpers return HTML strings that the Astro template
  // has to insert with set:html.
  await expect(page.locator('#donut-legend li')).toHaveCount(4);
  await expect(page.locator('#leader-list li')).toHaveCount(5);
  await expect(page.locator('#dc-cards .dc-card')).toHaveCount(4);
  await expect(page.locator('#statistics')).not.toContainText('<li');
  // The diagram is fully server-rendered; packets are a JS-only extra.
  await expect(page.locator('#network-diagram .node')).toHaveCount(11);
  await expect(page.locator('#network-diagram .packet')).toHaveCount(0);

  await page.goto('/relayers/');
  await expect(page.getByRole('heading', { name: 'Relayer directory', level: 1 })).toBeVisible();
  await expect(page.getByText(/live directory needs JavaScript/i)).toBeVisible();
  for (const element of await page.locator('.js-only').all()) {
    await expect(element).toBeHidden();
  }
});
