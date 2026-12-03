import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const screenshotDirectory = join('e2e', 'screenshots');
const sceneEvidenceDirectory = join('.still-kiroween', 'evidence', 'scene-refinement');
const sceneEvidencePhase = process.env.SCENE_EVIDENCE_PHASE === 'before' ? 'before' : 'after';
const SCENE_WIDTH = 480;
const SCENE_HEIGHT = 300;
const INTRODUCTION = "Linters check if your Kiro rules are valid. Still Kiroween checks if they're still alive — and which agent they're haunting.";
const GHOST_CODES = ['dead-path', 'legacy-hook', 'legacy-agent', 'zero-match', 'broken-hook'] as const;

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
  return join(screenshotDirectory, `web-design-${name}.png`);
}

function rectanglesDoNotOverlap(first: StageRect, second: StageRect): boolean {
  return first.right <= second.left
    || first.left >= second.right
    || first.bottom <= second.top
    || first.top >= second.bottom;
}

/** Box in page coordinates, so scrolling a button into view does not read as a layout shift. */
async function pageBox(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  return locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + window.scrollX, y: rect.top + window.scrollY, width: rect.width, height: rect.height };
  });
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
  const { canvas, topbar, dock, viewport } = await stageGeometry(page);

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
  expect(dock.top).toBeGreaterThanOrEqual(0);
  expect(dock.bottom).toBeLessThanOrEqual(viewport.height);
}

async function expectProductGuide(page: Page): Promise<void> {
  await expect(page.locator('.stage-topbar h1')).toHaveText('Still Kiroween');
  await expect(page.getByText(INTRODUCTION, { exact: true })).toBeVisible();
  await expect(page.getByText('This is a web demo.', { exact: false })).toBeVisible();
  await expect(page.getByText('The original product is a Kiro IDE extension.', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Install the extension' })).toHaveAttribute(
    'href',
    'https://github.com/parkc31/still-kiroween#install-the-extension',
  );
  await expect(page.getByRole('heading', { name: 'How to use' })).toBeAttached();
  await expect(page.getByRole('heading', { name: 'What the ghosts mean' })).toBeAttached();
  for (const code of GHOST_CODES) await expect(page.getByText(code, { exact: true })).toBeAttached();
  await expect(page.getByText('Scrolls are steering rules, clocks are hooks, and boards are agent profiles.')).toBeAttached();
}

async function expectSelectedEvidence(page: Page): Promise<void> {
  const selection = page.locator('.stage-topbar__selection');
  await expect(selection).toContainText('Selected evidence:');
  await expect(selection).not.toHaveAttribute('data-empty', 'true');
}

/** The frame hugs the fitted canvas, and the scene's own edge columns are not near-black. */
async function expectNoLetterbox(page: Page): Promise<void> {
  const result = await page.evaluate(() => {
    const frame = document.querySelector('.scene-frame--scene-only');
    const canvas = document.querySelector<HTMLCanvasElement>('#still-kiroween-scene');
    const context = canvas?.getContext('2d');
    if (frame === null || canvas === null || context === null || context === undefined) {
      throw new Error('The web demo scene is missing.');
    }
    const edgeLuminance = (x: number): number => {
      const { data } = context.getImageData(x, 0, 2, canvas.height);
      let sum = 0;
      for (let index = 0; index < data.length; index += 4) {
        sum += 0.2126 * data[index]! + 0.7152 * data[index + 1]! + 0.0722 * data[index + 2]!;
      }
      return sum / (data.length / 4);
    };
    const frameRect = frame.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    return {
      dx: Math.max(Math.abs(frameRect.left - canvasRect.left), Math.abs(frameRect.right - canvasRect.right)),
      dy: Math.max(Math.abs(frameRect.top - canvasRect.top), Math.abs(frameRect.bottom - canvasRect.bottom)),
      left: edgeLuminance(0),
      right: edgeLuminance(canvas.width - 2),
    };
  });
  expect(result.dx).toBeLessThanOrEqual(0.5);
  expect(result.dy).toBeLessThanOrEqual(0.5);
  expect(result.left).toBeGreaterThan(40);
  expect(result.right).toBeGreaterThan(40);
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

async function openDemo(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto('/?sample=haunted-demo&seconds=0');
  await expect(page.locator('#still-kiroween-scene')).toBeVisible();
}

async function prepareHostSceneEvidence(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.body.removeAttribute('data-stage-view');
    document.querySelector('.stage-topbar')?.remove();
    document.querySelector('.stage-dock')?.remove();
    document.querySelector('.stage-guide')?.remove();
    window.dispatchEvent(new Event('resize'));
  });
  await page.waitForTimeout(50);
}

async function captureSceneEvidence(page: Page, viewport: string, hostScene = false): Promise<void> {
  const [width, height] = viewport.split('x').map(Number) as [number, number];
  await openDemo(page, width, height);
  if (hostScene) await prepareHostSceneEvidence(page);
  const canvas = page.locator('#still-kiroween-scene');
  const bounds = await canvas.boundingBox();
  expect(bounds).not.toBeNull();
  expect((bounds?.width ?? 0) / (bounds?.height ?? 1)).toBeCloseTo(SCENE_WIDTH / SCENE_HEIGHT, 3);
  expect(bounds?.width ?? Infinity).toBeLessThanOrEqual(width);
  if (hostScene) {
    expect(bounds?.width).toBeCloseTo(528, 3);
    expect(bounds?.height).toBeCloseTo(330, 3);
  }
  await page.screenshot({
    path: join(sceneEvidenceDirectory, `${sceneEvidencePhase}-${viewport}.png`),
  });
}

test('captures the scene refinement target viewports without distortion', async ({ page }) => {
  mkdirSync(sceneEvidenceDirectory, { recursive: true });
  await captureSceneEvidence(page, '650x330', true);
  await captureSceneEvidence(page, '1024x640');
  await captureSceneEvidence(page, '1440x900');
  await captureSceneEvidence(page, '390x844');
});

test('presents the judge-facing product guide and core workflow at 1440x900', async ({ page }) => {
  mkdirSync(screenshotDirectory, { recursive: true });
  await openDemo(page, 1440, 900);

  await expectProductGuide(page);
  await expect(page.locator('.stage-topbar__summary')).toContainText('0% haunted, 5 ghosts');
  await expect(page.locator('.stage-a11y__ghost')).toHaveCount(5);
  await expect(page.locator('.stage-a11y__ghost')).toContainText([
    'cute', 'cute', 'cute', 'cute', 'cute',
  ]);
  await expect(page.getByLabel('Sample repository')).toHaveValue('haunted-demo');
  await expectStageGeometry(page);
  await expectOneScreen(page);
  await page.screenshot({ path: screenshotPath('1440x900'), fullPage: true });

  const initialGhostCount = await page.locator('.stage-a11y__ghost').count();
  await page.getByRole('button', { name: 'Let it rot' }).click();
  await expect(page.locator('.stage-topbar__summary')).toContainText('100% haunted');
  await page.screenshot({ path: screenshotPath('1440x900-haunted'), fullPage: true });

  const ghost = page.locator('.stage-a11y__ghost').first();
  await activateSceneGhost(ghost);
  await expectSelectedEvidence(page);
  await page.screenshot({ path: screenshotPath('1440x900-selected'), fullPage: true });

  await activateSceneGhost(ghost);
  await expect(page.locator('.stage-notice')).toContainText('in this session');
  await expect(page.getByRole('button', { name: 'Copy fix' })).toBeVisible();
  await page.screenshot({ path: screenshotPath('1440x900-exorcised'), fullPage: true });
  await page.getByRole('button', { name: 'Copy fix' }).click();
  await expect(page.locator('.stage-a11y__ghost')).toHaveCount(initialGhostCount - 1);

  await page.getByLabel('Sample repository').selectOption('christmas-ready');
  await expect(page.locator('.stage-topbar__summary')).toContainText('0% haunted, 0 ghosts');
});

test('keeps scene and controls in the first viewport at 1024x768', async ({ page }) => {
  mkdirSync(screenshotDirectory, { recursive: true });
  await openDemo(page, 1024, 768);

  await expectProductGuide(page);
  await expectStageGeometry(page);
  await page.screenshot({ path: screenshotPath('1024x768'), fullPage: true });
});

test('orders scene, controls, then the guide on a 390x844 screen', async ({ page }) => {
  mkdirSync(screenshotDirectory, { recursive: true });
  await openDemo(page, 390, 844);

  await expectProductGuide(page);
  await expectStageGeometry(page);
  const positions = await page.evaluate(() => ({
    scene: document.querySelector('.still-kiroween-panel--scene-only')?.getBoundingClientRect().top ?? -1,
    controls: document.querySelector('.stage-dock')?.getBoundingClientRect().top ?? -1,
    guide: document.querySelector('.stage-guide')?.getBoundingClientRect().top ?? -1,
  }));
  expect(positions.scene).toBeLessThan(positions.controls);
  expect(positions.controls).toBeLessThan(positions.guide);
  await expect(page.locator('.stage-topbar__summary')).toContainText('0% haunted, 5 ghosts');
  await page.screenshot({ path: screenshotPath('390x844'), fullPage: true });
  await page.getByRole('button', { name: 'Let it rot' }).click();
  await expect(page.locator('.stage-topbar__summary')).toContainText('100% haunted');
  await page.screenshot({ path: screenshotPath('390x844-haunted'), fullPage: true });
});

test('maps a scaled canvas click to the logical ghost prop', async ({ page }) => {
  await openDemo(page, 1440, 900);
  await page.waitForTimeout(100);

  await expectStageGeometry(page);
  await clickLogicalScenePoint(page, 40, 42);
  await expectSelectedEvidence(page);
});

for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]] as const) {
  test(`keeps the scene fixed and unframed when evidence is selected at ${width}x${height}`, async ({ page }) => {
    await openDemo(page, width, height);
    const selection = page.locator('.stage-topbar__selection');
    await expect(selection).toHaveAttribute('data-empty', 'true');
    const before = await page.locator('#still-kiroween-scene').boundingBox();
    const slotBefore = await selection.boundingBox();
    await expectNoLetterbox(page);

    await activateSceneGhost(page.locator('.stage-a11y__ghost').first());
    await expectSelectedEvidence(page);
    const after = await page.locator('#still-kiroween-scene').boundingBox();
    const slotAfter = await selection.boundingBox();

    expect(before).not.toBeNull();
    expect(after).toEqual(before);
    expect(slotAfter).toEqual(slotBefore);
    const title = await selection.getAttribute('title');
    expect(title?.startsWith('Selected evidence: ')).toBe(true);
    expect(await selection.textContent()).toContain(title?.slice('Selected evidence: '.length) ?? '<missing>');
    await expectNoLetterbox(page);
  });
}

for (const [width, height] of [[1440, 900], [1024, 768], [1024, 640], [390, 844]] as const) {
  test(`keeps the canvas box identical through select and exorcise at ${width}x${height}`, async ({ page }) => {
    await openDemo(page, width, height);
    const canvas = page.locator('#still-kiroween-scene');
    const before = await pageBox(canvas);

    const ghost = page.locator('.stage-a11y__ghost').first();
    await activateSceneGhost(ghost);
    await expectSelectedEvidence(page);
    const selected = await pageBox(canvas);

    await activateSceneGhost(ghost);
    await expect(page.locator('.stage-notice')).toContainText('in this session');
    await expect(page.locator('.stage-notice')).toContainText('The Kiro IDE extension applies this as a Quick Fix to the real file.');
    await expect(page.getByRole('button', { name: 'Copy fix' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Dismiss' })).toBeVisible();
    const exorcised = await pageBox(canvas);

    expect(before.width).toBeGreaterThan(0);
    expect(selected).toEqual(before);
    expect(exorcised).toEqual(before);
    if (width >= 1180) await expectOneScreen(page);

    await page.getByRole('button', { name: 'Dismiss' }).click();
    await expect(page.locator('.stage-notice')).toHaveCount(0);
    expect(await pageBox(canvas)).toEqual(before);
  });
}

for (const [width, height] of [[1440, 900], [1024, 768]] as const) {
  test(`aligns the evidence line and controls to a height-limited scene at ${width}x${height}`, async ({ page }) => {
    await openDemo(page, width, height);
    const edges = await page.evaluate(() => {
      const edgesOf = (selector: string): { left: number; right: number } => {
        const rect = document.querySelector(selector)?.getBoundingClientRect();
        if (rect === undefined) throw new Error(`Missing ${selector}`);
        return { left: rect.left, right: rect.right };
      };
      return {
        canvas: edgesOf('#still-kiroween-scene'),
        column: edgesOf('.still-kiroween-panel--scene-only'),
        selection: edgesOf('.stage-topbar__selection'),
        dock: edgesOf('.stage-dock'),
      };
    });

    expect(edges.canvas.right - edges.canvas.left).toBeLessThan(edges.column.right - edges.column.left);
    for (const part of [edges.selection, edges.dock]) {
      expect(Math.abs(part.left - edges.canvas.left)).toBeLessThanOrEqual(1);
      expect(Math.abs(part.right - edges.canvas.right)).toBeLessThanOrEqual(1);
    }
  });
}

test('shows focus and suppresses decorative motion when requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openDemo(page, 1024, 768);

  const sample = page.getByLabel('Sample repository');
  await sample.focus();
  await expect(sample).toBeFocused();
  const focusStyle = await sample.evaluate((element) => {
    const style = getComputedStyle(element);
    return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
  });
  expect(focusStyle.outlineStyle).not.toBe('none');
  expect(Number.parseFloat(focusStyle.outlineWidth)).toBeGreaterThanOrEqual(3);

  const rotButton = page.getByRole('button', { name: 'Let it rot' });
  const animationDuration = await rotButton.evaluate((element) => getComputedStyle(element).animationDuration);
  expect(Number.parseFloat(animationDuration)).toBeLessThanOrEqual(0.00001);
  await expect(page.getByRole('link', { name: 'Install the extension' })).toHaveAttribute('target', '_blank');
  await expect(page.getByRole('link', { name: 'Install the extension' })).toHaveAttribute('rel', 'noopener');
});

test('keeps the full legacy panel available through the sidebar URL', async ({ page }) => {
  await page.goto('/?sample=haunted-demo&view=sidebar');

  await expect(page.locator('.panel-header')).toContainText('STILL KIROWEEN');
  await expect(page.locator('.pipeline')).toBeVisible();
  await expect(page.locator('.ghosts')).toBeVisible();
  await expect(page.locator('.stage-topbar')).toHaveCount(0);
});
