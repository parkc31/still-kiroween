import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const screenshotDirectory = join('e2e', 'screenshots');
const SCENE_WIDTH = 480;
const SCENE_HEIGHT = 300;

interface StageRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

interface StageGeometry {
  canvas: StageRect & { cssAspectRatio: number; backingAspectRatio: number };
  topbar: StageRect;
  dock: StageRect;
  viewport: { width: number; height: number; scrollHeight: number };
}

function screenshotPath(name: string): string {
  return join(screenshotDirectory, `web-stage-fix-${name}.png`);
}

function rectanglesDoNotOverlap(first: StageRect, second: StageRect): boolean {
  return first.right <= second.left
    || first.left >= second.right
    || first.bottom <= second.top
    || first.top >= second.bottom;
}

async function activateSceneGhost(button: Locator): Promise<void> {
  await button.evaluate((element: HTMLElement) => element.click());
}

async function expectOneScreen(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.scrollingElement?.scrollHeight ?? 0))
    .toBeLessThanOrEqual(await page.evaluate(() => window.innerHeight));
}

async function stageGeometry(page: Page): Promise<StageGeometry> {
  return page.evaluate(() => {
    const rectOf = (element: Element): StageRect => {
      const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    };
    const canvas = document.querySelector<HTMLCanvasElement>('#still-kiroween-scene');
    const topbar = document.querySelector<HTMLElement>('.stage-topbar');
    const dock = document.querySelector<HTMLElement>('.stage-dock');
    if (canvas === null || topbar === null || dock === null) {
      throw new Error('The web demo stage is missing a required element.');
    }

    const canvasRect = rectOf(canvas);
    return {
      canvas: {
        ...canvasRect,
        cssAspectRatio: canvasRect.width / canvasRect.height,
        backingAspectRatio: canvas.width / canvas.height,
      },
      topbar: rectOf(topbar),
      dock: rectOf(dock),
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
        scrollHeight: document.scrollingElement?.scrollHeight ?? 0,
      },
    };
  });
}

async function expectStageGeometry(page: Page): Promise<void> {
  const geometry = await stageGeometry(page);
  const { canvas, topbar, dock, viewport } = geometry;

  expect(canvas.left).toBeGreaterThanOrEqual(0);
  expect(canvas.top).toBeGreaterThanOrEqual(0);
  expect(canvas.right).toBeLessThanOrEqual(viewport.width);
  expect(canvas.bottom).toBeLessThanOrEqual(viewport.height);
  expect(canvas.width).toBeGreaterThan(0);
  expect(canvas.height).toBeGreaterThan(0);
  expect(canvas.cssAspectRatio).toBeCloseTo(SCENE_WIDTH / SCENE_HEIGHT, 3);
  expect(canvas.backingAspectRatio).toBeCloseTo(SCENE_WIDTH / SCENE_HEIGHT, 3);
  expect(rectanglesDoNotOverlap(canvas, topbar)).toBe(true);
  expect(rectanglesDoNotOverlap(canvas, dock)).toBe(true);
  expect(viewport.scrollHeight).toBeLessThanOrEqual(viewport.height);
}

async function clickLogicalScenePoint(page: Page, x: number, y: number): Promise<void> {
  const point = await page.locator('#still-kiroween-scene').evaluate((canvas, logicalPoint) => {
    const bounds = canvas.getBoundingClientRect();
    return {
      clientX: bounds.left + (logicalPoint.x / logicalPoint.width) * bounds.width,
      clientY: bounds.top + (logicalPoint.y / logicalPoint.height) * bounds.height,
    };
  }, { x, y, width: SCENE_WIDTH, height: SCENE_HEIGHT });

  await page.mouse.click(point.clientX, point.clientY);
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
  await expect(page.locator('.stage-topbar__summary')).toHaveCount(1);
  await expect(page.locator('.scene-frame__summary')).toHaveCount(0);
  await expectStageGeometry(page);
  await expectOneScreen(page);
  await page.screenshot({ path: screenshotPath('1440x900-haunt-0') });

  const initialGhostCount = await page.locator('.stage-a11y__ghost').count();
  expect(initialGhostCount).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Let it rot' }).click();
  await expect(page.locator('.stage-topbar__summary')).toContainText('100% haunted');
  await expectStageGeometry(page);
  await expectOneScreen(page);
  await page.screenshot({ path: screenshotPath('1440x900-haunt-1') });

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
  await page.screenshot({ path: screenshotPath('1440x900-exorcised') });

  await page.getByRole('button', { name: 'Christmas ready' }).click();
  await expect(page.locator('.stage-topbar__summary')).toContainText('0% haunted');
});

test('maps a scaled canvas click to the logical ghost prop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?sample=haunted-demo&seconds=0');
  await page.waitForTimeout(100);

  await expectStageGeometry(page);
  await clickLogicalScenePoint(page, 40, 42);
  await expect(page.locator('.stage-topbar__selection')).toContainText("Why it's a ghost:");
});

test('keeps the stage inside a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?sample=haunted-demo&haunt=0');

  await expect(page.locator('.stage-topbar')).toBeVisible();
  await expect(page.locator('.stage-dock')).toBeVisible();
  await expectStageGeometry(page);
  await expectOneScreen(page);
  await page.screenshot({ path: screenshotPath('390x844') });
});

test('keeps the full legacy panel available through the sidebar URL', async ({ page }) => {
  await page.goto('/?sample=haunted-demo&view=sidebar');

  await expect(page.locator('.panel-header')).toContainText('STILL KIROWEEN');
  await expect(page.locator('.pipeline')).toBeVisible();
  await expect(page.locator('.ghosts')).toBeVisible();
  await expect(page.locator('.stage-topbar')).toHaveCount(0);
});
