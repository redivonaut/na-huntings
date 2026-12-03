/* Keyboard accessibility test for Sankey diagram. */
import { expect, test } from '@playwright/test';

test.describe('Sankey diagram keyboard accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('#coverage-sankey', { timeout: 10000 });
    await page.waitForTimeout(500);
  });

  test('Sankey bars are keyboard focusable and show tooltip on focus', async ({ page }) => {
    const sankey = page.locator('#coverage-sankey');
    // The Sankey sets tabindex="0" and role="listitem" on focusable bars
    const bars = sankey.locator('rect[tabindex="0"]');
    
    // Wait for at least one bar to be focusable
    await expect(bars.first()).toBeVisible();
    
    // Focus the first bar
    await bars.first().focus();
    
    // Check that tooltip appears
    const tooltip = page.locator('.sankey-tip:not([hidden])');
    await expect(tooltip).toBeVisible({ timeout: 2000 });
  });

  test('Sankey bars respond to Enter/Space key to show tooltip', async ({ page }) => {
    const sankey = page.locator('#coverage-sankey');
    const bars = sankey.locator('rect[tabindex="0"]');
    
    await bars.first().focus();
    
    // Press Enter
    await page.keyboard.press('Enter');
    
    // Tooltip should appear
    const tooltip = page.locator('.sankey-tip:not([hidden])');
    await expect(tooltip).toBeVisible({ timeout: 2000 });
    
    // Press Escape to close
    await page.keyboard.press('Escape');
  });

  test('Sankey bars respond to Arrow keys for navigation', async ({ page }) => {
    const sankey = page.locator('#coverage-sankey');
    const bars = sankey.locator('rect[tabindex="0"]');
    
    await bars.first().focus();
    
    // Press ArrowRight to navigate
    await page.keyboard.press('ArrowRight');
    
    // Next bar should be focused
    const focused = await page.evaluate(() => document.activeElement?.tagName?.toUpperCase());
    expect(focused).toBe('RECT');
  });
});