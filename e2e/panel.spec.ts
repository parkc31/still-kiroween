import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const screenshotDirectory = join('e2e', 'screenshots');

function screenshotPath(name: string): string {
  return join(screenshotDirectory, `web-stage-${name}.png`);
}

async function activateSceneGhost(button: Locator): Promise<void> {
  await button.evaluate((element: HTMLElement) => element.click());
}

async function expectOneScreen(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.scrollingElement?.scrollHeight ?? 0))
    .toBeLessThanOrEqual(await page.evaluate(() => window.innerHeight));
}

test('keeps the web demo on a one-screen stage and supports its core controls', async ({ page }) => {
  mkdirSync(screenshotDirectory, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?sample=haunted-demo&seconds=0');

  await expect(page.locator('.stage-topbar')).toContainText('STILL KIROWEEN');
  await expect(page.locator('.stage-topbar')).toContainText('WEB DEMO');
  await expect(page.getByRole('link', { name: 'Get the extension' })).toHaveAttribute(
    'href',
    'https://github.com/parkc31/still-kiroween#install-the-extension',
  );
  await expect(page.locator('.stage-dock')).toBeVisible();
  await expectOneScreen(page);
  await page.screenshot({ path: screenshotPath('cute-1440x900') });

  const initialGhostCount = await page.locator('.stage-a11y__ghost').count();
  expect(initialGhostCount).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Let it rot' }).click();
  await expect(page.locator('.stage-topbar__summary')).toContainText('100% haunted');
  await expectOneScreen(page);
  await page.screenshot({ path: screenshotPath('final-1440x900') });

  const ghost = page.locator('.stage-a11y__ghost').first();
  await activateSceneGhost(ghost);
  await expect(page.locator('.stage-dock__hint')).toHaveCount(0);
  await expect(page.locator('.stage-topbar__selection')).toContainText("Why it's a ghost:");
  await activateSceneGhost(ghost);
  await expect(page.locator('.stage-notice')).toContainText('this session only');
  await expect(page.getByRole('button', { name: 'Copy fix' })).toBeVisible();
  await page.getByRole('button', { name: 'Copy fix' }).click();
  await expect(page.locator('.stage-a11y__ghost')).toHaveCount(initialGhostCount - 1);
  await expectOneScreen(page);
  await page.screenshot({ path: screenshotPath('exorcised-1440x900') });

  await page.getByRole('button', { name: 'Christmas ready' }).click();
  await expect(page.locator('.stage-topbar__summary')).toContainText('0% haunted');
});

test('keeps the stage inside a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?sample=haunted-demo&haunt=0');

  await expect(page.locator('.stage-topbar')).toBeVisible();
  await expect(page.locator('.stage-dock')).toBeVisible();
  await expectOneScreen(page);
  await page.screenshot({ path: screenshotPath('cute-390x844') });
});

test('keeps the full legacy panel available through the sidebar URL', async ({ page }) => {
  await page.goto('/?sample=haunted-demo&view=sidebar');

  await expect(page.locator('.panel-header')).toContainText('STILL KIROWEEN');
  await expect(page.locator('.pipeline')).toBeVisible();
  await expect(page.locator('.ghosts')).toBeVisible();
  await expect(page.locator('.stage-topbar')).toHaveCount(0);
});
