import type { Exorcism, HostToPanel, PipelineEvent } from '../contracts';
import { demoSamples, findDemoSample } from '../samples';
import { presentDemoPipelineAgents } from '../samples/demoPipeline';
import { derivePanel, withHauntOverride } from './derive';
import { exorcise, hauntingAt, scan } from './engine';
import { bootPanel } from './boot';
import {
  activeGhostId,
  applyChrome,
  copyText,
  declaredPanelView,
  exposeMountedPanel,
  focusGhost,
  getReducedMotionQuery,
  removeMountedPanel,
} from './domUtils';
import { handlePanelClick } from './panelClick';
import { handlePanelKeyboard } from './panelKeyboard';
import { createInitialPanelState, reducePanelState, type PanelState } from './state';
import { createScenePresenter } from './scenePresenter';
import { toSceneState } from './sceneState';
import { parseDemoUrlParams } from './urlParams';
import { resolvePanelView, sceneGhostAction } from './sceneMode';
import demoRunsJsonl from '../samples/runs/demo.jsonl?raw';
import {
  assignRecordedRuns,
  createPipelineReplay,
  createRotPlayback,
  cuteDemoStartDate,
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
  let rotPlayback: RotPlayback | null = null;
  let replay: PipelineReplay | null = null;
  let replayRenderHandle: number | null = null;
  let activeExorcism: Exorcism | null = null;
  let errorMessage: string | null = null;
  let hauntOverride: number | null = null;
  let stageHintVisible = true;
  let exorcisedRuleFile: string | null = null;
  let sceneGhostClickInProgress = false;
  let destroyed = false;

  const urlParams = parseDemoUrlParams(window.location.search);
  const panelBoot = bootPanel({ onHostMessage: receiveHostMessage });
  const panelView = resolvePanelView(urlParams.view, declaredPanelView(), panelBoot.mode);
  const presenter = createScenePresenter({
    root,
    onGhostClick: handleSceneGhostClick,
    onAgentClick: (agentId) => {
      highlightAgent(root, derivePanel(state, hauntingAt).ghosts.map(({ ghost }) => ghost), agentId);
    },
  });
  const mediaQuery = getReducedMotionQuery();
  const onMotionChange = () => render();
  const onWindowResize = () => presenter.resize(panelView);
  mediaQuery?.addEventListener('change', onMotionChange);
  if (panelView === 'scene') window.addEventListener('resize', onWindowResize);

  root.dataset.panelMode = panelBoot.mode;
  root.dataset.panelView = panelView;
  if (isWebStage()) document.body.dataset.stageView = 'true';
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
        exorcisedRuleFile = null;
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
    exorcisedRuleFile = null;
    errorMessage = null;
    state = reducePanelState(state, { type: 'selectSample', sampleId: sample.id });
    const result = scan(sample.snapshot);
    const displayedResult = sample.id === DEFAULT_DEMO_SAMPLE
      ? presentDemoPipelineAgents(result)
      : result;
    const today = sample.id === DEFAULT_DEMO_SAMPLE
      ? cuteDemoStartDate(displayedResult, sample.snapshot.scannedAt)
      : sample.snapshot.scannedAt;
    state = reducePanelState(state, {
      type: 'setScan',
      snapshot: sample.snapshot,
      result: displayedResult,
      today,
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

    const durationMs = seconds === undefined ? ROT_DURATION_MS : seconds * 1000;
    const startDate = state.today ?? state.snapshot.scannedAt;
    const targetOffsetDays = requiredRotOffsetDays(state.scan, startDate, hauntingAt);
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
      durationMs: seconds === undefined ? ROT_DURATION_MS : seconds * 1000,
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
    const derived = withHauntOverride(derivePanel(state, hauntingAt), hauntOverride);
    applyChrome(derived.hauntedPercent);
    presenter.render({
      derived,
      sceneState: toSceneState(
        state.scan?.agents ?? [],
        derived,
        state.exorcisedGhostIds,
        mediaQuery?.matches ?? false,
      ),
      isDemo: state.scan?.isDemo ?? false,
      mode: panelBoot.mode,
      view: panelView,
      samples: demoSamples,
      selectedSampleId: state.sampleId,
      rotState: rotPlayback?.state() ?? 'idle',
      activeExorcism,
      canUndo: state.exorcismHistory.length > 0,
      errorMessage,
      stageHintVisible,
      exorcisedRuleFile,
    });
  }

  function handleSceneGhostClick(ghostId: string): void {
    sceneGhostClickInProgress = true;
    // Microtasks run between listeners of one native click, before the root
    // listener sees it. A task runs after the whole dispatch has finished.
    setTimeout(() => {
      sceneGhostClickInProgress = false;
    }, 0);
    handleGhostClick(ghostId);
  }

  function handleGhostClick(ghostId: string): void {
    if (isWebStage()) {
      stageHintVisible = false;
      exorcisedRuleFile = null;
    }
    if (sceneGhostAction(panelView, state.selectedGhostId, ghostId) === 'exorcise') {
      exorciseGhost(ghostId);
      return;
    }
    selectGhost(ghostId);
  }

  function clearSceneSelection(): void {
    if (isWebStage()) exorcisedRuleFile = null;
    if (state.selectedGhostId === null) return;
    state = reducePanelState(state, { type: 'select', ghostId: null });
    render();
  }

  function isWebStage(): boolean {
    return panelBoot.mode === 'web' && panelView === 'scene';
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
      if (isWebStage()) exorcisedRuleFile = selected.ghost.ruleFile;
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
    handlePanelClick({
      event,
      view: panelView,
      exorciseGhost,
      undo: () => {
        activeExorcism = null;
        state = reducePanelState(state, { type: 'undo' });
        render();
      },
      copyFix: () => void copyFix(),
      closeStageNotice: () => {
        exorcisedRuleFile = null;
        render();
      },
      selectSample: (sampleId) => {
        exorcisedRuleFile = null;
        loadSample(sampleId);
        render();
      },
      toggleRot: () => {
        exorcisedRuleFile = null;
        toggleRot();
      },
      selectGhost: handleGhostClick,
      clearSceneSelection,
      consumeSceneGhostClick,
    });
  }

  function consumeSceneGhostClick(): boolean {
    if (!sceneGhostClickInProgress) return false;
    sceneGhostClickInProgress = false;
    return true;
  }

  function onChange(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement) || target.dataset.action !== 'select-sample') return;
    loadSample(target.value);
    render();
  }

  function onKeyDown(event: KeyboardEvent): void {
    handlePanelKeyboard({
      event,
      view: panelView,
      selectedGhostId: state.selectedGhostId,
      ghostIds: derivePanel(state, hauntingAt).ghosts.map(({ ghost }) => ghost.id),
      activeGhostId: activeGhostId(),
      clearSelection: clearSceneSelection,
      focusGhost: (ghostId) => focusGhost(root, ghostId),
      selectGhost,
      exorciseGhost,
    });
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
    if (text === '' || await copyText(root, text)) return;
    errorMessage = 'Copy is unavailable in this browser.';
    render();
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
    presenter.destroy();
    document.body.style.removeProperty('--haunt');
    document.body.style.removeProperty('--haunt-chrome');
    delete document.body.dataset.hauntedChrome;
    delete document.body.dataset.stageView;
    panelBoot.destroy();
    removeMountedPanel(mounted);
  }
}
