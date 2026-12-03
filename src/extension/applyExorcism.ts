import * as vscode from 'vscode';
import type { Exorcism } from '../contracts.js';
import { createWorkspaceEdit, type AdapterState } from './vscodeAdapters.js';

function editedFiles(exorcism: Exorcism): string[] {
  return [...new Set(exorcism.edits.map((edit) => edit.file))];
}

function fileUri(root: vscode.Uri, file: string): vscode.Uri {
  return vscode.Uri.joinPath(root, ...file.split('/'));
}

/**
 * Applies an exorcism and saves the touched files.
 * Line edits only resolve against open documents, and the scanner reads from
 * disk, so the files are opened first and saved after the edit.
 */
export async function applyExorcismAndSave(
  state: AdapterState,
  exorcism: Exorcism
): Promise<boolean> {
  const documents = await Promise.all(
    editedFiles(exorcism).map((file) =>
      vscode.workspace.openTextDocument(fileUri(state.root, file))
    )
  );
  const applied = await vscode.workspace.applyEdit(createWorkspaceEdit(state, exorcism));
  if (!applied) return false;
  const saved = await Promise.all(documents.map((document) => document.save()));
  return saved.every(Boolean);
}
