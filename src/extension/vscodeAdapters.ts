import * as vscode from 'vscode';
import type {
  Exorcism,
  Ghost,
  ISODate,
  RunStatus,
  ScanResult
} from '../contracts.js';
import { buildCodeAction } from './codeActions.js';
import { buildDiagnostics } from './diagnostics.js';
import { buildHoverMarkdown } from './hover.js';
import { buildStatusBarState } from './statusBar.js';

export interface AdapterState {
  root: vscode.Uri;
  result: ScanResult;
  runs: readonly RunStatus[];
  today: ISODate;
}

export type StateReader = () => AdapterState;
export type ExorcismReader = (ghost: Ghost) => Exorcism | null | Promise<Exorcism | null>;

function relativePath(uri: vscode.Uri): string {
  return vscode.workspace.asRelativePath(uri, false).replaceAll('\\', '/');
}

function ghostForPosition(
  document: vscode.TextDocument,
  position: vscode.Position,
  state: AdapterState
): Ghost | null {
  const documentPath = relativePath(document.uri);
  return state.result.ghosts.find((ghost) => {
    if (ghost.ruleFile !== documentPath) return false;
    const line = ghost.evidence[0]?.line ?? 0;
    return Math.max(0, line - 1) === position.line;
  }) ?? null;
}

function safeRelativeSegments(file: string): string[] | null {
  if (file.startsWith('/') || file.includes('\\')) return null;
  const segments = file.split('/');
  if (segments.some((segment) => segment.length === 0 || segment === '.' || segment === '..')) {
    return null;
  }
  return segments;
}

function workspaceUri(root: vscode.Uri, file: string): vscode.Uri | null {
  const segments = safeRelativeSegments(file);
  return segments === null ? null : vscode.Uri.joinPath(root, ...segments);
}

function applyLineEdits(
  edit: vscode.WorkspaceEdit,
  state: AdapterState,
  edits: Exorcism['edits']
): void {
  edits.forEach((lineEdit) => {
    const uri = workspaceUri(state.root, lineEdit.file);
    if (uri === null || lineEdit.line < 1) return;

    const document = vscode.workspace.textDocuments.find(
      (candidate) => candidate.uri.toString() === uri.toString()
    );
    if (document === undefined || lineEdit.line > document.lineCount) return;

    const line = document.lineAt(lineEdit.line - 1);
    if (lineEdit.newText === null) {
      edit.delete(uri, line.rangeIncludingLineBreak);
    } else {
      edit.replace(uri, line.range, lineEdit.newText);
    }
  });
}

/** Replaces the VS Code diagnostic collection with the latest pure scan output. */
export function applyDiagnostics(
  collection: vscode.DiagnosticCollection,
  state: AdapterState
): void {
  collection.clear();
  const grouped = new Map<string, vscode.Diagnostic[]>();

  buildDiagnostics(state.result).forEach((diagnostic) => {
    const uri = workspaceUri(state.root, diagnostic.file);
    if (uri === null) return;

    const line = Math.max(0, diagnostic.line - 1);
    const range = new vscode.Range(line, 0, line, Number.MAX_SAFE_INTEGER);
    const severity = diagnostic.severity === 'error'
      ? vscode.DiagnosticSeverity.Error
      : vscode.DiagnosticSeverity.Warning;
    const item = new vscode.Diagnostic(range, diagnostic.message, severity);
    const key = uri.toString();
    grouped.set(key, [...(grouped.get(key) ?? []), item]);
  });

  grouped.forEach((diagnostics, key) => {
    const uri = vscode.Uri.parse(key);
    collection.set(uri, diagnostics);
  });
}

export function createHoverProvider(getState: StateReader): vscode.HoverProvider {
  return {
    provideHover(document, position) {
      const state = getState();
      const ghost = ghostForPosition(document, position, state);
      if (ghost === null) return undefined;

      return new vscode.Hover(
        new vscode.MarkdownString(buildHoverMarkdown(ghost, state.runs, state.today))
      );
    }
  };
}

export function createCodeActionProvider(
  getState: StateReader,
  getExorcism: ExorcismReader
): vscode.CodeActionProvider<vscode.CodeAction> {
  return {
    async provideCodeActions(document, range) {
      const state = getState();
      const ghost = ghostForPosition(document, range.start, state);
      if (ghost === null) return [];

      const exorcism = await getExorcism(ghost);
      if (exorcism === null) return [];

      const plan = buildCodeAction(exorcism);
      const action = new vscode.CodeAction(plan.title, vscode.CodeActionKind.QuickFix);
      if ('edits' in plan) {
        const workspaceEdit = new vscode.WorkspaceEdit();
        applyLineEdits(workspaceEdit, state, plan.edits);
        action.edit = workspaceEdit;
      } else {
        action.command = {
          command: 'stillKiroween.showDiff',
          title: 'Open exorcism diff',
          arguments: [plan.diffDoc.title, plan.diffDoc.content]
        };
      }
      return [action];
    }
  };
}

export function createFileDecorationProvider(
  getState: StateReader,
  onDidChangeFileDecorations?: vscode.Event<undefined>
): vscode.FileDecorationProvider {
  const provider: vscode.FileDecorationProvider = {
    provideFileDecoration(uri) {
      const file = relativePath(uri);
      const haunted = getState().result.ghosts.some((ghost) => ghost.ruleFile === file);
      return haunted
        ? new vscode.FileDecoration('👻', 'Still Kiroween: haunted rule')
        : undefined;
    }
  };
  if (onDidChangeFileDecorations !== undefined) {
    provider.onDidChangeFileDecorations = onDidChangeFileDecorations;
  }
  return provider;
}

/** Updates the status bar from pure status text and final-stage state. */
export function applyStatusBar(
  item: vscode.StatusBarItem,
  state: AdapterState,
  denied: number
): void {
  const status = buildStatusBarState({
    ghosts: state.result.ghosts,
    runs: state.runs,
    denied
  });
  item.text = status.text;
  item.tooltip = 'Still Kiroween';
  item.backgroundColor = status.warning
    ? new vscode.ThemeColor('statusBarItem.errorBackground')
    : undefined;
}

export function ghostAtCursor(
  editor: vscode.TextEditor,
  state: AdapterState
): Ghost | null {
  return ghostForPosition(editor.document, editor.selection.active, state);
}

export function createWorkspaceEdit(
  state: AdapterState,
  exorcism: Exorcism
): vscode.WorkspaceEdit {
  const edit = new vscode.WorkspaceEdit();
  applyLineEdits(edit, state, exorcism.edits);
  return edit;
}
