import * as vscode from 'vscode';
import { buildEditorLayout } from './layoutModel.js';

export interface ArrangeOptions {
  openScene: (column: vscode.ViewColumn) => void;
}

/** Applies the 3-group layout, opens the scene top right and a terminal bottom right. */
export async function arrangeWorkspaceLayout(options: ArrangeOptions): Promise<void> {
  await vscode.commands.executeCommand('workbench.action.closeSidebar');
  await vscode.commands.executeCommand('workbench.action.closePanel');
  await vscode.commands.executeCommand('vscode.setEditorLayout', buildEditorLayout());
  options.openScene(vscode.ViewColumn.Two);
  const terminal = vscode.window.createTerminal({
    name: 'Terminal',
    location: { viewColumn: vscode.ViewColumn.Three, preserveFocus: true }
  });
  terminal.show(true);
}
