import type { Exorcism, SceneHandle, SceneState } from '../contracts';
import type { DemoSample } from '../samples';
import type { PanelDerived } from './derive';
import { createScene } from './engine';
import type { PanelMode } from './hostBridge';
import { sceneCanvasSize, type PanelView } from './sceneMode';
import { renderExorcismDetail } from './ui/detail';
import { renderDemoControls } from './ui/demoControls';
import { renderPanelLayout } from './ui/layout';
import { renderStage } from './ui/stage';

export interface PanelRenderInput {
  derived: PanelDerived;
  sceneState: SceneState;
  isDemo: boolean;
  mode: PanelMode;
  view: PanelView;
  samples: readonly DemoSample[];
  selectedSampleId: string | null;
  rotState: 'idle' | 'playing' | 'complete';
  activeExorcism: Exorcism | null;
  canUndo: boolean;
  errorMessage: string | null;
  stageHintVisible: boolean;
  exorcisedRuleFile: string | null;
}

export interface ScenePresenter {
  render(input: PanelRenderInput): void;
  resize(view: PanelView): void;
  destroy(): void;
}

export interface ScenePresenterOptions {
  root: HTMLElement;
  onGhostClick(ghostId: string): void;
  onAgentClick(agentId: string): void;
}

/** Owns the Canvas lifecycle while the app re-renders the surrounding panel chrome. */
export function createScenePresenter({ root, onGhostClick, onAgentClick }: ScenePresenterOptions): ScenePresenter {
  let scene: SceneHandle | null = null;
  let currentView: PanelView = 'sidebar';
  let currentMode: PanelMode = 'web';
  let resizeObserver: ResizeObserver | null = null;

  return {
    render(input) {
      currentView = input.view;
      currentMode = input.mode;
      const liveCanvas = scene === null ? null : root.querySelector<HTMLCanvasElement>('#still-kiroween-scene');
      root.innerHTML = renderMarkup(input);
      if (!reuseScene(liveCanvas, input.sceneState)) mountScene(input.sceneState);
      observeCanvasArea();
      resizeScene(input.view);
    },
    resize: resizeScene,
    destroy() {
      resizeObserver?.disconnect();
      resizeObserver = null;
      scene?.destroy();
      scene = null;
    },
  };

  function reuseScene(liveCanvas: HTMLCanvasElement | null, state: SceneState): boolean {
    const placeholder = root.querySelector<HTMLCanvasElement>('#still-kiroween-scene');
    if (scene === null || liveCanvas === null || placeholder === null) {
      scene?.destroy();
      scene = null;
      return false;
    }

    placeholder.replaceWith(liveCanvas);
    scene.update(state);
    return true;
  }

  function mountScene(state: SceneState): void {
    const canvas = root.querySelector<HTMLCanvasElement>('#still-kiroween-scene');
    if (canvas === null) return;

    try {
      scene = createScene(canvas);
      scene.update(state);
      scene.onGhostClick(onGhostClick);
      scene.onAgentClick(onAgentClick);
    } catch {
      scene = null;
      root.insertAdjacentHTML('beforeend', '<p class="panel-error" role="alert">The haunted office scene could not be rendered.</p>');
    }
  }

  function observeCanvasArea(): void {
    resizeObserver?.disconnect();
    if (currentView !== 'scene' || typeof ResizeObserver === 'undefined') return;
    const area = root.querySelector<HTMLElement>(isWebStage() ? '.still-kiroween-panel--scene-only' : '.scene-frame__canvas-area');
    if (area === null) return;
    resizeObserver ??= new ResizeObserver(() => resizeScene(currentView));
    resizeObserver.observe(area);
  }

  function resizeScene(view: PanelView): void {
    if (view !== 'scene') return;
    const frame = root.querySelector<HTMLElement>('.scene-frame--scene-only');
    const canvas = root.querySelector<HTMLCanvasElement>('#still-kiroween-scene');
    if (frame === null || canvas === null) return;

    if (isWebStage()) {
      fitWebStageFrame(frame, canvas);
      return;
    }
    frame.style.removeProperty('width');
    frame.style.removeProperty('height');
    const canvasArea = frame.querySelector<HTMLElement>('.scene-frame__canvas-area') ?? frame;
    const size = sceneCanvasSize(canvasArea.clientWidth, canvasArea.clientHeight);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;
  }

  /**
   * The web stage shrinks the frame to the fitted canvas, so no letterbox is left inside it.
   * The fitted width is shared as a CSS variable so the evidence line and controls can align to it.
   */
  function fitWebStageFrame(frame: HTMLElement, canvas: HTMLCanvasElement): void {
    const host = frame.parentElement ?? frame;
    const size = sceneCanvasSize(host.clientWidth, host.clientHeight);
    for (const element of [frame, canvas]) {
      element.style.width = `${size.width}px`;
      element.style.height = `${size.height}px`;
    }
    if (size.width > 0) root.style.setProperty('--stage-frame-width', `${size.width}px`);
  }

  function isWebStage(): boolean {
    return currentView === 'scene' && currentMode === 'web' && document.body.dataset.stageView === 'true';
  }
}

function renderMarkup(input: PanelRenderInput): string {
  const { derived, view, mode } = input;
  const detail = view === 'scene' ? '' : renderExorcismDetail({
    selectedGhost: derived.selectedGhost,
    exorcism: input.activeExorcism,
    canUndo: input.canUndo,
  });
  const demoControls = view === 'sidebar' && mode === 'web'
    ? renderDemoControls({
      samples: input.samples,
      selectedSampleId: input.selectedSampleId,
      rotState: input.rotState,
    })
    : '';
  const error = view === 'scene' || input.errorMessage === null
    ? ''
    : `<p class="panel-error" role="alert">${input.errorMessage}</p>`;
  const stage = view === 'scene' && mode === 'web'
    ? renderStage({
      derived,
      isDemo: input.isDemo,
      samples: input.samples,
      selectedSampleId: input.selectedSampleId,
      rotState: input.rotState,
      hintVisible: input.stageHintVisible,
      exorcism: input.activeExorcism,
      exorcisedRuleFile: input.exorcisedRuleFile,
    })
    : '';

  return `${stage}${renderPanelLayout({ derived, isDemo: input.isDemo, view })}${detail}${demoControls}${error}`;
}
