import { expect, test } from '@playwright/test';

/* The simplified diagram: Source -> World & DC LS -> hub -> the 4 DCs.
   Static SVG first; JS adds packets, highlighting and hunt-layer dimming. */

test('diagram shows the four-stage flow with travelling packets', async ({ page }) => {
  await page.goto('/');
  const diagram = page.locator('#network-diagram');
  await expect(diagram.locator('.node')).toHaveCount(11);
  await expect(diagram.locator('.link.flow')).toHaveCount(10);
  await expect(diagram.locator('.packet')).toHaveCount(10);
  for (const label of ['DISCORD', 'FALOOP', 'WORLD & DC LS', 'NA RELAY']) {
    await expect(diagram.getByText(label, { exact: true })).toBeVisible();
  }
  // No column headers, no old local-relay blurb, and no arrowheads anywhere.
  for (const label of ['SOURCE', 'SPOTTED IN', 'RELAY HUB', 'DESTINATION']) {
    await expect(diagram.getByText(label, { exact: true })).toHaveCount(0);
  }
  await expect(diagram.getByText('spotted & relayed locally', { exact: true })).toHaveCount(0);
  await expect(diagram.locator('marker')).toHaveCount(0);
  await expect(diagram.locator('.link[marker-end]')).toHaveCount(0);
  // The hub carries a dedicated focus ring, and the canvas is auto-sized.
  await expect(diagram.locator('.hub-focus-ring')).toHaveCount(1);
  const vb = (await diagram.getAttribute('viewBox'))!.split(/\s+/).map(Number);
  expect(vb).toEqual([-12, 11, 1156, 478]);
});

test('hovering the hub spotlights its links and updates the caption', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-node="hub"]').hover();
  await expect(page.locator('#network-diagram')).toHaveAttribute('data-active-node', 'hub');
  await expect(page.locator('#diagram-caption')).toContainText('NA Relay Network receives');
  await expect(page.locator('#network-diagram .link.is-connected')).toHaveCount(5);
});

test('turning a hunt type off dims only that source and syncs its toggle buttons', async ({
  page,
}) => {
  await page.goto('/');
  const trainBtn = page.locator('[data-hunt-layer="train"]');
  const srankBtn = page.locator('[data-hunt-layer="srank"]');
  const bossBtn = page.locator('[data-hunt-layer="boss"]');
  await trainBtn.click();
  await expect(page.locator('[data-node="hunt-train"]')).toHaveClass(/is-off/);
  await expect(page.locator('[data-node="s-rank"]')).not.toHaveClass(/is-off/);
  await expect(page.locator('#network-diagram .packet.is-off')).toHaveCount(1);
  // Buttons must report the same state visually (active) and to AT (aria-pressed).
  await expect(trainBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(trainBtn).not.toHaveClass(/active/);
  await expect(srankBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(srankBtn).toHaveClass(/active/);
  await expect(bossBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(bossBtn).toHaveClass(/active/);

  // Spotlighting another node must not resurrect the toggled-off source/packet.
  await page.locator('[data-node="hub"]').hover();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const packet = document.querySelector<SVGGElement>('#network-diagram .packet.is-off');
        const node = document.querySelector<SVGGElement>('[data-node="hunt-train"]');
        return packet && node
          ? [getComputedStyle(packet).opacity, getComputedStyle(node).opacity]
          : null;
      })
    )
    .toEqual(['0', '0.22']);

  // Toggling back on restores button state for all three.
  await trainBtn.click();
  await expect(trainBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(trainBtn).toHaveClass(/active/);
  await expect(srankBtn).toHaveClass(/active/);
  await expect(bossBtn).toHaveClass(/active/);
});

test('keyboard focus spotlights the hub with its focus ring and caption', async ({ page }) => {
  await page.goto('/');
  // Real Tabbing (programmatic .focus() does not reliably trigger :focus-visible).
  let focused = false;
  for (let i = 0; i < 40 && !focused; i++) {
    await page.keyboard.press('Tab');
    focused = await page.evaluate(
      () => document.activeElement?.getAttribute('data-node') === 'hub'
    );
  }
  expect(focused).toBe(true);
  await expect(page.locator('#network-diagram')).toHaveAttribute('data-active-node', 'hub');
  await expect(page.locator('#diagram-caption')).toContainText('NA Relay Network receives');
  const ringOpacity = await page.evaluate(
    () => getComputedStyle(document.querySelector('.hub-focus-ring')!).opacity
  );
  expect(ringOpacity).toBe('1');
});

test('pointer movement does not transform nodes (no parallax JS)', async ({ page }) => {
  await page.goto('/');
  const box = await page.locator('#network-diagram').boundingBox();
  await page.mouse.move(box!.x + box!.width * 0.95, box!.y + box!.height * 0.1, { steps: 12 });
  await page.waitForTimeout(500);
  // No inline transforms are left behind on any node.
  const styled = await page.locator('#network-diagram .node[style*="transform"]').count();
  expect(styled).toBe(0);
});

test('reduced motion shows the static diagram without packets', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#network-diagram .node')).toHaveCount(11);
  await expect(page.locator('#network-diagram .packet')).toHaveCount(0);
});
