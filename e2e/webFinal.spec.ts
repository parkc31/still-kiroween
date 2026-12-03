import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

/** Review captures for the final web demo pass. The folder is git-ignored runner state. */
const evidenceDirectory = join('.still-kiroween', 'evidence', 'web-final');

async function open(page: Page, width: number, height: number, haunt?: number): Promise<void> {
  await page.setViewportSize({ width, height });
  const rot = haunt === undefined ? '' : `&haunt=${haunt}`;
  await page.goto(`/?sample=haunted-demo&seconds=0${rot}`);
  await expect(page.locator('#still-kiroween-scene')).toBeVisible();
  await page.waitForTimeout(150);
}

async function capture(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: join(evidenceDirectory, `${name}.png`), fullPage: true });
}

test.beforeAll(() => {
  mkdirSync(evidenceDirectory, { recursive: true });
});

for (const [width, height] of [[1440, 900], [1024, 640]] as const) {
  test(`captures unselected, selected, and exorcised states at ${width}x${height}`, async ({ page }) => {
    await open(page, width, height);
    await capture(page, `${width}x${height}-unselected`);

    const ghost = page.locator('.stage-a11y__ghost').first();
    await ghost.evaluate((element: HTMLElement) => element.click());
    await expect(page.locator('.stage-topbar__selection')).toContainText('Selected evidence:');
    await capture(page, `${width}x${height}-selected`);

    await ghost.evaluate((element: HTMLElement) => element.click());
    await expect(page.getByRole('button', { name: 'Copy fix' })).toBeVisible();
    await capture(page, `${width}x${height}-exorcised`);
  });
}

test('captures the narrow layout at 390x844', async ({ page }) => {
  await open(page, 390, 844);
  await capture(page, '390x844');
});

for (const haunt of [0, 1] as const) {
  test(`captures badges, status icons, and props at haunt ${haunt}`, async ({ page }) => {
    await open(page, 1440, 900, haunt);
    await page.locator('#still-kiroween-scene').screenshot({ path: join(evidenceDirectory, `haunt-${haunt}-scene.png`) });
  });
}
