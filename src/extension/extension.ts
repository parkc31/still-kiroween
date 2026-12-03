import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import type { Exorcism, Ghost, RepoSnapshot } from '../contracts.js';
import { applyExorcismAndSave } from './applyExorcism.js';
import { createExtensionEngine } from './engine.js';
import { createGitDateResolver } from './gitDates.js';
import { arrangeWorkspaceLayout } from './layout.js';
import {
  PANEL_VIEW_ID,
  PanelProvider,
  type PanelScanMessage
} from './panelProvider.js';
import { createRunsReader } from './runsWatcher.js';
import {
  applyDiagnostics,
  applyStatusBar,
  createCodeActionProvider,
  createFileDecorationProvider,
  createHoverProvider,
  ghostAtCursor,
  type AdapterState
} from './vscodeAdapters.js';
import { buildWorkspaceSnapshot } from './workspaceSnapshot.js';

const RESCAN_DEBOUNCE_MS = 300;
const WORKSPACE_EXCLUDE = '{**/.gitignore,**/.git/**,**/node_modules/**,**/dist/**}';

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function relativePath(uri: vscode.Uri): string {
  return vscode.workspace.asRelativePath(uri, false).replaceAll('\\', '/');
}

function workspaceUri(root: vscode.Uri, file: string): vscode.Uri {
  return vscode.Uri.joinPath(root, ...file.split('/'));
}

function emptySnapshot(day: string): RepoSnapshot {
  return {
    name: 'workspace',
    source: 'workspace',
    isDemo: false,
    scannedAt: day,
    files: [],
    contents: {},
    lastModified: {}
  };
}

function parseEvent(line: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(line);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

function deniedEventCount(root: vscode.Uri): number {
  const eventsPath = path.join(root.fsPath, '.still-kiroween', 'events.jsonl');
  try {
    return fs.readFileSync(eventsPath, 'utf8')
      .split('\n')
      .filter((line) => line.trim().length > 0)
      .map(parseEvent)
      .filter((event) => {
        if (event === null) return false;
        if (event.type === 'denied') return true;
        return typeof event.note === 'string'
          && /(denied|not allowed|permission)/i.test(event.note);
      }).length;
  } catch {
    return 0;
  }
}

async function readWorkspaceText(uri: vscode.Uri): Promise<string | null> {
  try {
    return new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));
  } catch {
    return null;
  }
}

async function readWorkspaceMtime(uri: vscode.Uri): Promise<string | null> {
  try {
    return new Date((await vscode.workspace.fs.stat(uri)).mtime)
      .toISOString()
      .slice(0, 10);
  } catch {
    return null;
  }
}

async function readWorkspaceSnapshot(
  folder: vscode.WorkspaceFolder,
  dateOf: (file: string) => string | null,
  mtimeDates: Map<string, string>
): Promise<RepoSnapshot> {
  const uris = await vscode.workspace.findFiles(
    '**/*',
    WORKSPACE_EXCLUDE,
    20_000
  );
  const fileList = uris.map(relativePath);
  const snapshotFiles = fileList.filter((file) => (
    file === 'package.json' || file.startsWith('.kiro/')
  ));
  const contents = new Map<string, string>();

  await Promise.all(snapshotFiles.map(async (file) => {
    const uri = workspaceUri(folder.uri, file);
    if (file === 'package.json' || file.startsWith('.kiro/')) {
      const content = await readWorkspaceText(uri);
      if (content !== null) contents.set(file, content);
    }
    if (file.startsWith('.kiro/')) {
      const mtime = await readWorkspaceMtime(uri);
      if (mtime !== null) mtimeDates.set(file, mtime);
    }
  }));

  return buildWorkspaceSnapshot({
    fileList,
    readFile: (file) => contents.get(file) ?? null,
    dateOf,
    today: today(),
    name: folder.name
  });
}

function addWatcherListeners(
  context: vscode.ExtensionContext,
  watcher: vscode.FileSystemWatcher,
  onChange: (uri: vscode.Uri) => void
): void {
  context.subscriptions.push(
    watcher,
    watcher.onDidCreate(onChange),
    watcher.onDidChange(onChange),
    watcher.onDidDelete(onChange)
  );
}

export function activate(context: vscode.ExtensionContext): void {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (folder === undefined) return;

  const root = folder.uri;
  const engine = createExtensionEngine();
  const mtimeDates = new Map<string, string>();
  const dateResolver = createGitDateResolver({
    cwd: root.fsPath,
    fallbackDate: (file) => mtimeDates.get(file) ?? null
  });
  const runsReader = createRunsReader({
    runsDirectory: path.join(root.fsPath, '.still-kiroween', 'runs')
  });
  const diagnosticCollection = vscode.languages.createDiagnosticCollection('Still Kiroween');
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  const decorationChanges = new vscode.EventEmitter<undefined>();
  let currentSnapshot = emptySnapshot(today());
  let currentState: AdapterState = {
    root,
    result: engine.scan(currentSnapshot),
    runs: [],
    today: currentSnapshot.scannedAt
  };
  let refreshing = false;
  let refreshPending = false;
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  const getScan = (): PanelScanMessage => ({
    type: 'scan',
    snapshot: currentSnapshot,
    result: currentState.result,
    today: currentState.today
  });

  const updateEditorState = (): void => {
    applyDiagnostics(diagnosticCollection, currentState);
    applyStatusBar(statusBar, currentState, deniedEventCount(root));
    decorationChanges.fire(undefined);
  };

  const updateRuns = (): void => {
    const runs = runsReader.read();
    currentState = { ...currentState, runs };
    applyStatusBar(statusBar, currentState, deniedEventCount(root));
    void panelProvider.sendRuns(runs);
  };

  const refresh = async (): Promise<void> => {
    if (refreshing) {
      refreshPending = true;
      return;
    }
    refreshing = true;
    try {
      do {
        refreshPending = false;
        const scanDate = today();
        const snapshot = await readWorkspaceSnapshot(
          folder,
          dateResolver.dateOf,
          mtimeDates
        );
        currentSnapshot = snapshot;
        currentState = {
          root,
          result: engine.scan(snapshot),
          runs: currentState.runs,
          today: scanDate
        };
        updateEditorState();
        await panelProvider.sendScan(getScan());
      } while (refreshPending);
    } catch {
      vscode.window.setStatusBarMessage('Still Kiroween could not scan this workspace.', 4_000);
    } finally {
      refreshing = false;
    }
  };

  const scheduleRefresh = (uri?: vscode.Uri): void => {
    if (uri !== undefined) {
      const file = relativePath(uri);
      if (file.startsWith('.kiro/')) dateResolver.invalidate(file);
    }
    if (debounceTimer !== undefined) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = undefined;
      void refresh();
    }, RESCAN_DEBOUNCE_MS);
  };

  const openRule = async (ghostId: string): Promise<void> => {
    const ghost = currentState.result.ghosts.find((item) => item.id === ghostId);
    if (ghost === undefined) return;
    const document = await vscode.workspace.openTextDocument(
      workspaceUri(root, ghost.ruleFile)
    );
    const line = Math.max(0, (ghost.evidence[0]?.line ?? 1) - 1);
    await vscode.window.showTextDocument(document, {
      viewColumn: codeColumn(),
      selection: new vscode.Range(line, 0, line, 0),
      preview: false
    });
  };

  const getExorcism = async (ghost: Ghost): Promise<Exorcism | null> =>
    engine.exorcise(ghost, currentSnapshot);
  const exorciseFromPanel = async (ghostId: string): Promise<boolean> => {
    const ghost = currentState.result.ghosts.find((item) => item.id === ghostId);
    if (ghost === undefined) return false;
    const exorcism = engine.exorcise(ghost, currentSnapshot);
    if (exorcism.edits.length === 0) {
      const document = await vscode.workspace.openTextDocument({
        language: 'diff',
        content: exorcism.diff
      });
      await vscode.window.showTextDocument(document, { viewColumn: codeColumn(), preview: false });
      return false;
    }
    try {
      const applied = await applyExorcismAndSave(currentState, exorcism);
      if (applied) void refresh();
      return applied;
    } catch {
      vscode.window.setStatusBarMessage('Still Kiroween could not apply this exorcism.', 4_000);
      return false;
    }
  };
  const exorciseCurrent = async (): Promise<void> => {
    const editor = vscode.window.activeTextEditor;
    if (editor === undefined) return;
    const ghost = ghostAtCursor(editor, currentState);
    if (ghost === null) {
      void vscode.window.showInformationMessage('No ghost is haunting this line.');
      return;
    }
    await exorciseFromPanel(ghost.id);
  };

  let sceneTab: vscode.WebviewPanel | undefined;
  /** Code opens in the left group, never on top of the scene tab. */
  const codeColumn = (): vscode.ViewColumn =>
    sceneTab?.viewColumn === vscode.ViewColumn.One
      ? vscode.ViewColumn.Two
      : vscode.ViewColumn.One;
  let arranging = false;
  const autoArrange = (): void => {
    const enabled = vscode.workspace
      .getConfiguration('stillKiroween')
      .get<boolean>('autoArrangeLayout', true);
    if (!enabled || arranging || sceneTab !== undefined) return;
    arranging = true;
    void arrangeWorkspaceLayout({ openScene: (column) => openScene(column) })
      .finally(() => {
        arranging = false;
      });
  };
  const panelProvider = new PanelProvider({
    context,
    vscodeApi: { joinPath: vscode.Uri.joinPath },
    getScan,
    openRule,
    exorcise: exorciseFromPanel,
    onViewVisible: () => autoArrange()
  });

  function openScene(column: vscode.ViewColumn): void {
    if (sceneTab !== undefined) {
      sceneTab.reveal(column, false);
      return;
    }
    const tab = vscode.window.createWebviewPanel(
      'stillKiroween.editor',
      'Still Kiroween',
      { viewColumn: column, preserveFocus: false },
      { retainContextWhenHidden: true }
    );
    sceneTab = tab;
    tab.onDidDispose(() => {
      sceneTab = undefined;
    });
    panelProvider.attachWebview(tab.webview, tab.onDidDispose, 'scene');
  }
  context.subscriptions.push(
    diagnosticCollection,
    statusBar,
    decorationChanges,
    vscode.languages.registerHoverProvider(
      { scheme: 'file' },
      createHoverProvider(() => currentState)
    ),
    vscode.languages.registerCodeActionsProvider(
      { scheme: 'file' },
      createCodeActionProvider(() => currentState, getExorcism),
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
    ),
    vscode.window.registerFileDecorationProvider(
      createFileDecorationProvider(() => currentState, decorationChanges.event)
    ),
    vscode.window.registerWebviewViewProvider(PANEL_VIEW_ID, panelProvider),
    vscode.commands.registerCommand('stillKiroween.openInEditor', () => openScene(vscode.ViewColumn.Beside)),
    vscode.commands.registerCommand('stillKiroween.arrangeLayout', () =>
      arrangeWorkspaceLayout({ openScene })
    ),
    vscode.commands.registerCommand('stillKiroween.rescan', () => refresh()),
    vscode.commands.registerCommand('stillKiroween.exorcise', () => exorciseCurrent()),
    vscode.commands.registerCommand('stillKiroween.showReport', async () => {
      const report = await vscode.workspace.openTextDocument(
        workspaceUri(root, 'docs/PIPELINE_REPORT.md')
      );
      await vscode.window.showTextDocument(report, { viewColumn: codeColumn(), preview: false });
    }),
    vscode.commands.registerCommand(
      'stillKiroween.showDiff',
      async (title: unknown, content: unknown) => {
        if (typeof title !== 'string' || typeof content !== 'string') return;
        const document = await vscode.workspace.openTextDocument({
          language: 'diff',
          content
        });
        await vscode.window.showTextDocument(document, { viewColumn: codeColumn(), preview: false });
      }
    ),
    vscode.window.onDidChangeActiveTextEditor(() => {
      if (currentState.today !== today()) scheduleRefresh();
    })
  );

  const rulesWatcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(root, '.kiro/**')
  );
  const packageWatcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(root, '**/{package.json,package-lock.json,yarn.lock,pnpm-lock.yaml,*.lock}')
  );
  const runsWatcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(root, '.still-kiroween/runs/*.json')
  );
  addWatcherListeners(context, rulesWatcher, scheduleRefresh);
  addWatcherListeners(context, packageWatcher, scheduleRefresh);
  addWatcherListeners(context, runsWatcher, () => updateRuns());

  statusBar.show();
  updateRuns();
  void refresh();
}

export function deactivate(): void {
  // VS Code disposes registered resources through the extension context.
}
