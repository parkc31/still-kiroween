import * as vscode from 'vscode';
import { buildEditorLayout } from './layoutModel.js';

/** Kiro IDE's chat editor (custom editor id) and the command that moves chat into an editor tab. */
const KIRO_CHAT_EDITOR = 'kiro.views.agentChat';
const KIRO_CHAT_VIEW_FOCUS = 'kiroAgent.chatView.focus';
const KIRO_MOVE_CHAT_TO_EDITOR = 'kiroAgent.sessions.moveToEditor';
const CHAT_TAB_TIMEOUT_MS = 4_000;

export interface ArrangeOptions {
  openScene: (column: vscode.ViewColumn) => void;
}

function findChatTab(): vscode.Tab | undefined {
  return vscode.window.tabGroups.all
    .flatMap((group) => group.tabs)
    .find((tab) =>
      tab.input instanceof vscode.TabInputCustom && tab.input.viewType === KIRO_CHAT_EDITOR
    );
}

function chatTabExists(): boolean {
  return findChatTab() !== undefined;
}

/** If Kiro opened the chat in another group, move it (it is the active editor) to group 3. */
async function moveChatToThirdGroup(): Promise<void> {
  const tab = findChatTab();
  if (tab === undefined || tab.group.viewColumn === vscode.ViewColumn.Three) return;
  if (tab.isActive && tab.group.isActive) {
    await vscode.commands.executeCommand('workbench.action.moveEditorToThirdGroup');
  }
}

function waitForChatTab(timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const finish = (found: boolean): void => {
      clearTimeout(timer);
      listener.dispose();
      resolve(found);
    };
    const listener = vscode.window.tabGroups.onDidChangeTabs(() => {
      if (chatTabExists()) finish(true);
    });
    const timer = setTimeout(() => finish(chatTabExists()), timeoutMs);
  });
}

/**
 * Moves the Kiro chat session into the bottom-right group.
 * Kiro opens the chat editor in the active group, so group 3 is focused first.
 * Returns false when this is not Kiro IDE or the chat did not move in time.
 */
async function placeKiroChat(): Promise<boolean> {
  if (chatTabExists()) return true;
  const commands = await vscode.commands.getCommands(true);
  if (!commands.includes(KIRO_MOVE_CHAT_TO_EDITOR)) return false;
  try {
    if (commands.includes(KIRO_CHAT_VIEW_FOCUS)) {
      await vscode.commands.executeCommand(KIRO_CHAT_VIEW_FOCUS);
    }
    await vscode.commands.executeCommand('workbench.action.focusThirdEditorGroup');
    const opened = waitForChatTab(CHAT_TAB_TIMEOUT_MS);
    await vscode.commands.executeCommand(KIRO_MOVE_CHAT_TO_EDITOR);
    if (!(await opened)) return false;
    await moveChatToThirdGroup();
    await vscode.commands.executeCommand('workbench.action.closeAuxiliaryBar');
    return true;
  } catch {
    return false;
  }
}

function openTerminal(): void {
  const terminal = vscode.window.createTerminal({
    name: 'Terminal',
    location: { viewColumn: vscode.ViewColumn.Three, preserveFocus: true }
  });
  terminal.show(true);
}

/** Applies the 3-group layout: code left, scene top right, Kiro chat (or a terminal) bottom right. */
export async function arrangeWorkspaceLayout(options: ArrangeOptions): Promise<void> {
  await vscode.commands.executeCommand('workbench.action.closeSidebar');
  await vscode.commands.executeCommand('workbench.action.closePanel');
  await vscode.commands.executeCommand('vscode.setEditorLayout', buildEditorLayout());
  options.openScene(vscode.ViewColumn.Two);
  if (!(await placeKiroChat())) openTerminal();
}
