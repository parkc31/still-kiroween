import type {
  Exorcism,
  HostToPanel,
  PipelineEvent,
  SceneHandle,
  SceneState,
} from '../contracts';
import { demoSamples, findDemoSample } from '../samples';
import { presentDemoPipelineAgents } from '../samples/demoPipeline';
import { derivePanel, hauntChromeRatio, hauntRatio, withHauntOverride } from './derive';
import { createScene, exorcise, hauntingAt, scan } from './engine';
import { bootPanel } from './boot';
import { nextGhostId } from './keyboard';
import { createInitialPanelState, reducePanelState, type PanelState } from './state';
import { renderExorcismDetail } from './ui/detail';
import { renderDemoControls } from './ui/demoControls';
import { renderPanelLayout } from './ui/layout';
import { parseDemoUrlParams } from './urlParams';
import { resolvePanelView, sceneCanvasSize, sceneGhostAction } from './sceneMode';
import demoRunsJsonl from '../samples/runs/demo.jsonl?raw';
import {
  assignRecordedRuns,
  createPipelineReplay,
  createRotPlayback,
  parsePipelineEvents,
  previewPipelineRuns,
  requiredRotOffsetDays,
  ROT_DURATION_MS,
  type PipelineReplay,
  type RotPlayback,
} from './webDemo';
import { highlightAgent } from './highlight';

export interface MountedPanel {
  destroy(): void;
  getState(): PanelState;
}

const REPLAY_RENDER_MS = 250;
const DEFAULT_RECORDING = 'demo';
const DEFAULT_DEMO_SAMPLE = 'haunted-demo';

/** Recorded pipeline runs bundled with the web demo (`?replay=demo`). */
const RECORDINGS: Readonly<Record<string, readonly PipelineEvent[]>> = {
  demo: parsePipelineEvents(demoRunsJsonl),
};

/** Mounts the shared panel app and exposes a small inspection handle for recordings. */
export function mountPanel(root: HTMLElement): MountedPanel {
  let state = createInitialPanelState();
  let scene: SceneHandle | null = null;
  let rotPlayback: RotPlayback | null = null;
  let replay: PipelineReplay | null = null;
  let replayRenderHandle: number | null = null;
  let activeExorcism: Exorcism | null = null;
  let errorMessage: string | null = null;
  let hauntOverride: number | null = null;
  let sceneGhostClickInProgress = false;
  let destroyed = false;

  const urlParams = parseDemoUrlParams(window.location.search);
  const panelView = resolvePanelView(urlParams.view, declaredPanelView());
  const mediaQuery = getReducedMotionQuery();
  const onMotionChange = () => render();
  const onWindowResize = () => applySceneSizing();
  mediaQuery?.addEventListener('change', onMotionChange);
  if (panelView === 'scene') window.addEventListener('resize', onWindowResize);

  const panelBoot = bootPanel({ onHostMessage: receiveHostMessage });
  root.dataset.panelMode = panelBoot.mode;
  root.dataset.panelView = panelView;
  if (panelBoot.mode === 'web') initializeWebDemo(urlParams);
  render();

  const mounted: MountedPanel = {
    destroy: () => destroy(),
    getState: () => state,
  };
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('keydown', onKeyDown);
  exposeMountedPanel(mounted);
  return mounted;

  function receiveHostMessage(message: HostToPanel): void {
    if (destroyed) return;

    switch (message.type) {
      case 'scan':
        rotPlayback?.destroy();
        rotPlayback = null;
        activeExorcism = null;
        state = reducePanelState(state, {
          type: 'setScan',
          snapshot: message.snapshot,
          result: message.result,
          today: message.today,
        });
        render();
        return;
      case 'runs':
        state = reducePanelState(state, { type: 'setRuns', runs: message.runs });
        render();
        return;
      case 'exorcised':
        activeExorcism = null;
        state = reducePanelState(state, { type: 'exorcise', ghostId: message.ghostId });
        render();
    }
  }

  function initializeWebDemo(params: ReturnType<typeof parseDemoUrlParams>): void {
    hauntOverride = params.haunt ?? null;
    const sampleId = params.sample ?? demoSamples[0]?.id;
    if (sampleId !== undefined) loadSample(sampleId, params.seconds);
    if (params.select !== undefined) state = reducePanelState(state, { type: 'select', ghostId: params.select });
    if (hauntOverride !== null) return;
    if (params.replay !== undefined) startReplay(params.replay, params.seconds);
    if (params.rot === true) rotPlayback?.play();
  }

  function loadSample(sampleId: string, seconds?: number): void {
    const sample = findDemoSample(sampleId);
    if (sample === null) {
      errorMessage = 'That demo sample is unavailable.';
      return;
    }

    rotPlayback?.destroy();
    replay?.stop();
    activeExorcism = null;
    errorMessage = null;
    state = reducePanelState(state, { type: 'selectSample', sampleId: sample.id });
    const result = scan(sample.snapshot);
    const displayedResult = sample.id === DEFAULT_DEMO_SAMPLE
      ? presentDemoPipelineAgents(result)
      : result;
    state = reducePanelState(state, {
      type: 'setScan',
      snapshot: sample.snapshot,
      result: displayedResult,
      today: sample.snapshot.scannedAt,
    });
    hydrateDemoPipeline(sample.id);
    prepareRotPlayback(seconds);
  }

  function hydrateDemoPipeline(sampleId: string): void {
    if (sampleId !== DEFAULT_DEMO_SAMPLE || state.scan === null) return;

    const events = RECORDINGS[DEFAULT_RECORDING] ?? [];
    const recordedRuns = previewPipelineRuns(events, events.length);
    state = reducePanelState(state, {
      type: 'setRuns',
      runs: assignRecordedRuns(state.scan.agents, recordedRuns),
    });
  }

  function prepareRotPlayback(seconds?: number): void {
    if (state.scan === null || state.snapshot === null) return;

    const durationMs = durationFromSeconds(seconds);
    const targetOffsetDays = requiredRotOffsetDays(state.scan, state.snapshot.scannedAt, hauntingAt);
    rotPlayback = createRotPlayback({
      targetOffsetDays,
      durationMs,
      onTick: (offsetDays) => {
        state = reducePanelState(state, { type: 'rotTick', offsetDays });
        render();
      },
      onReset: () => {
        state = reducePanelState(state, { type: 'resetRot' });
        render();
      },
    });
  }

  function startReplay(name: string, seconds?: number): void {
    const events = RECORDINGS[name];
    if (events === undefined || events.length === 0) return;

    replay?.stop();
    replay = createPipelineReplay({
      events,
      durationMs: durationFromSeconds(seconds),
      onRuns: (runs) => {
        state = reducePanelState(state, {
          type: 'setRuns',
          runs: panelBoot.mode === 'web' && state.scan !== null
            ? assignRecordedRuns(state.scan.agents, runs)
            : runs,
        });
        scheduleReplayRender();
      },
    });
    replay.start();
  }

  /** Coalesces replay updates (about 9 events per second) into at most one panel render per REPLAY_RENDER_MS. */
  function scheduleReplayRender(): void {
    if (replayRenderHandle !== null) return;
    replayRenderHandle = window.setTimeout(() => {
      replayRenderHandle = null;
      render();
    }, REPLAY_RENDER_MS);
  }

  function render(): void {
    if (destroyed) return;
    const liveCanvas = scene === null ? null : root.querySelector<HTMLCanvasElement>('#still-kiroween-scene');

    const derived = withHauntOverride(derivePanel(state, hauntingAt), hauntOverride);
    const haunt = hauntRatio(derived.hauntedPercent);
    document.body.style.setProperty('--haunt', `${haunt}`);
    document.body.style.setProperty('--haunt-chrome', `${hauntChromeRatio(derived.hauntedPercent)}`);
    document.body.dataset.hauntedChrome = haunt >= 0.4 ? 'true' : 'false';
    const detail = panelView === 'scene' ? '' : renderExorcismDetail({
      selectedGhost: derived.selectedGhost,
      exorcism: activeExorcism,
      canUndo: state.exorcismHistory.length > 0,
    });
    const demoControls = panelView === 'sidebar' && panelBoot.mode === 'web'
      ? renderDemoControls({
        samples: demoSamples,
        selectedSampleId: state.sampleId,
        rotState: rotPlayback?.state() ?? 'idle',
      })
      : '';
    const error = panelView === 'scene' || errorMessage === null
      ? ''
      : `<p class="panel-error" role="alert">${errorMessage}</p>`;

    root.innerHTML = `${renderPanelLayout({
      derived,
      isDemo: state.scan?.isDemo ?? false,
      view: panelView,
    })}${detail}${demoControls}${error}`;

    if (!reuseScene(liveCanvas, derived)) mountScene(derived);
    applySceneSizing();
  }

  /**
   * Keeps the running scene (and its canvas backing store and animation clock)
   * across panel re-renders: the fresh placeholder canvas is swapped for the live one.
   */
  function reuseScene(liveCanvas: HTMLCanvasElement | null, derived: ReturnType<typeof derivePanel>): boolean {
    const placeholder = root.querySelector<HTMLCanvasElement>('#still-kiroween-scene');
    if (scene === null || liveCanvas === null || placeholder === null) {
      scene?.destroy();
      scene = null;
      return false;
    }
    placeholder.replaceWith(liveCanvas);
    scene.update(createSceneState(derived));
    return true;
  }

  function mountScene(derived: ReturnType<typeof derivePanel>): void {
    const canvas = root.querySelector<HTMLCanvasElement>('#still-kiroween-scene');
    if (canvas === null) return;

    try {
      scene = createScene(canvas);
      scene.update(createSceneState(derived));
      scene.onGhostClick(handleSceneGhostClick);
      scene.onAgentClick((agentId) => {
        highlightAgent(root, derivePanel(state, hauntingAt).ghosts.map(({ ghost }) => ghost), agentId);
      });
    } catch {
      scene = null;
      errorMessage = 'The haunted office scene could not be rendered.';
      root.insertAdjacentHTML('beforeend', '<p class="panel-error" role="alert">The haunted office scene could not be rendered.</p>');
    }
  }

  function createSceneState(derived: ReturnType<typeof derivePanel>): SceneState {
    return {
      agents: state.scan?.agents ?? [],
      runtimes: derived.agents.map(({ agent, run }) => ({ agentId: agent.id, run })),
      ghosts: derived.ghosts.map(({ ghost }) => ghost),
      hauntings: derived.ghosts.map(({ haunting }) => haunting),
      exorcised: [...state.exorcisedGhostIds],
      selectedGhostId: state.selectedGhostId,
      reducedMotion: mediaQuery?.matches ?? false,
    };
  }

  function handleSceneGhostClick(ghostId: string): void {
    sceneGhostClickInProgress = true;
    queueMicrotask(() => {
      sceneGhostClickInProgress = false;
    });
    if (sceneGhostAction(panelView, state.selectedGhostId, ghostId) === 'exorcise') {
      exorciseGhost(ghostId);
      return;
    }
    selectGhost(ghostId);
  }

  function clearSceneSelection(): void {
    if (state.selectedGhostId === null) return;
    state = reducePanelState(state, { type: 'select', ghostId: null });
    render();
  }

  function applySceneSizing(): void {
    if (panelView !== 'scene') return;
    const frame = root.querySelector<HTMLElement>('.scene-frame--scene-only');
    const canvas = root.querySelector<HTMLCanvasElement>('#still-kiroween-scene');
    if (frame === null || canvas === null) return;

    const size = sceneCanvasSize(frame.clientWidth, frame.clientHeight);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;
  }

  function selectGhost(ghostId: string): void {
    state = reducePanelState(state, { type: 'select', ghostId });
    const result = panelBoot.bridge?.openRule(ghostId);
    if (result?.ok === false) errorMessage = result.error;
    render();
  }

  function exorciseGhost(ghostId: string): void {
    const selected = derivePanel(state, hauntingAt).ghosts.find(({ ghost }) => ghost.id === ghostId);
    if (selected === undefined || state.snapshot === null) return;

    try {
      activeExorcism = exorcise(selected.ghost, state.snapshot);
      const result = panelBoot.bridge?.exorcise(ghostId);
      if (result?.ok === false) errorMessage = result.error;
      state = reducePanelState(state, { type: 'exorcise', ghostId });
      render();
    } catch {
      errorMessage = 'The suggested fix could not be prepared.';
      render();
    }
  }

  function onClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const actionTarget = target.closest<HTMLElement>('[data-action]');
    const action = actionTarget?.dataset.action;
    if (action === 'exorcise') {
      const ghostId = actionTarget?.dataset.ghostId ?? state.selectedGhostId;
      if (ghostId !== null && ghostId !== undefined) exorciseGhost(ghostId);
      return;
    }
    if (action === 'undo') {
      activeExorcism = null;
      state = reducePanelState(state, { type: 'undo' });
      render();
      return;
    }
    if (action === 'copy-fix') {
      void copyFix();
      return;
    }
    if (action === 'toggle-rot') {
      toggleRot();
      return;
    }

    const ghostButton = target.closest<HTMLElement>('[data-ghost-id]');
    if (ghostButton?.dataset.ghostId !== undefined) {
      selectGhost(ghostButton.dataset.ghostId);
      return;
    }

    if (panelView === 'scene' && target.closest('#still-kiroween-scene') !== null) {
      if (sceneGhostClickInProgress) {
        sceneGhostClickInProgress = false;
        return;
      }
      clearSceneSelection();
    }
  }

  function onChange(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement) || target.dataset.action !== 'select-sample') return;
    loadSample(target.value);
    render();
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (isEditableTarget(event.target)) return;
    if (panelView === 'scene' && event.key === 'Escape') {
      event.preventDefault();
      clearSceneSelection();
      return;
    }
    const derived = derivePanel(state, hauntingAt);
    const ghostIds = derived.ghosts.map(({ ghost }) => ghost.id);

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const activeId = activeGhostId() ?? state.selectedGhostId;
      const direction = event.key === 'ArrowDown' ? 'next' : 'previous';
      focusGhost(nextGhostId(ghostIds, activeId, direction));
      return;
    }
    if (event.key === 'Enter') {
      const ghostId = activeGhostId() ?? state.selectedGhostId;
      if (ghostId !== null) {
        event.preventDefault();
        selectGhost(ghostId);
      }
      return;
    }
    if (event.key.toLowerCase() === 'e' && state.selectedGhostId !== null) {
      event.preventDefault();
      exorciseGhost(state.selectedGhostId);
    }
  }

  function toggleRot(): void {
    if (rotPlayback === null) return;
    if (rotPlayback.state() === 'idle') {
      rotPlayback.play();
      return;
    }
    rotPlayback.reset();
  }

  async function copyFix(): Promise<void> {
    const text = activeExorcism?.diff ?? '';
    if (text === '') return;

    try {
      if (navigator.clipboard !== undefined) {
        await navigator.clipboard.writeText(text);
        return;
      }
    } catch {
      // The fallback is necessary in webviews without Clipboard permission.
    }

    const textarea = root.querySelector<HTMLTextAreaElement>('.exorcism-detail__copy-source');
    if (textarea === null) {
      errorMessage = 'Copy is unavailable in this browser.';
      render();
      return;
    }
    textarea.focus();
    textarea.select();
    if (!document.execCommand('copy')) {
      errorMessage = 'Copy is unavailable in this browser.';
      render();
    }
  }

  function activeGhostId(): string | null {
    const activeElement = document.activeElement;
    if (!(activeElement instanceof HTMLElement)) return null;
    return activeElement.dataset.ghostId ?? null;
  }

  function focusGhost(ghostId: string | null): void {
    if (ghostId === null) return;
    const buttons = [...root.querySelectorAll<HTMLElement>('[data-ghost-id]')];
    buttons.find((button) => button.dataset.ghostId === ghostId)?.focus();
  }

  function destroy(): void {
    if (destroyed) return;
    destroyed = true;
    root.removeEventListener('click', onClick);
    root.removeEventListener('change', onChange);
    root.removeEventListener('keydown', onKeyDown);
    mediaQuery?.removeEventListener('change', onMotionChange);
    window.removeEventListener('resize', onWindowResize);
    rotPlayback?.destroy();
    replay?.stop();
    if (replayRenderHandle !== null) window.clearTimeout(replayRenderHandle);
    scene?.destroy();
    document.body.style.removeProperty('--haunt');
    document.body.style.removeProperty('--haunt-chrome');
    delete document.body.dataset.hauntedChrome;
    panelBoot.destroy();
    removeMountedPanel(mounted);
  }
}

function durationFromSeconds(seconds: number | undefined): number {
  return seconds === undefined ? ROT_DURATION_MS : seconds * 1000;
}

function declaredPanelView(): string | undefined {
  return document.documentElement.dataset.view ?? document.body.dataset.view;
}

function getReducedMotionQuery(): MediaQueryList | null {
  return typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)');
}

function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement
    || target instanceof HTMLTextAreaElement
    || target instanceof HTMLSelectElement;
}

function exposeMountedPanel(mounted: MountedPanel): void {
  Object.defineProperty(window, '__stillKiroween', {
    configurable: true,
    value: mounted,
  });
}

function removeMountedPanel(mounted: MountedPanel): void {
  if ((window as Window & { __stillKiroween?: MountedPanel }).__stillKiroween === mounted) {
    delete (window as Window & { __stillKiroween?: MountedPanel }).__stillKiroween;
  }
}
