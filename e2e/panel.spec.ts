import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const screenshotDirectory = join('e2e', 'screenshots');
const hauntedHeader = /STILL KIROWEEN · (\d+)% haunted/;

function screenshotPath(name: string): string {
  return join(screenshotDirectory, `${name}.png`);
}

test('ages and exorcises the haunted demo', async ({ page }) => {
  mkdirSync(screenshotDirectory, { recursive: true });
  await page.goto('/?sample=haunted-demo&seconds=0');

  const header = page.locator('.panel-header__status');
  const initialHeader = await header.textContent();
  const initialHauntedPercent = hauntedPercent(initialHeader);
  const ghostButtons = page.locator('button[data-ghost-id]');
  const initialGhostCount = await ghostButtons.count();

  expect(initialGhostCount).toBeGreaterThan(0);
  await page.screenshot({ path: screenshotPath('01-haunted-demo') });

  await page.getByRole('button', { name: 'Let it rot' }).click();
  await expect(header).toContainText('100% haunted');
  expect(hauntedPercent(await header.textContent())).toBeGreaterThan(initialHauntedPercent);
  await page.screenshot({ path: screenshotPath('02-rotting') });

  await ghostButtons.first().click();
  await expect(page.getByRole('heading', { name: 'EXORCISM' })).toBeVisible();
  await page.screenshot({ path: screenshotPath('03-selected-ghost') });

  await page.getByRole('button', { name: 'Exorcise' }).click();
  await expect(ghostButtons).toHaveCount(initialGhostCount - 1);
  await page.screenshot({ path: screenshotPath('04-exorcised') });
});

function hauntedPercent(headerText: string | null): number {
  const match = headerText?.match(hauntedHeader);
  if (match?.[1] === undefined) throw new Error('The haunted percentage is missing from the panel header.');

  return Number(match[1]);
}
