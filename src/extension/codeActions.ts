import type { Exorcism } from '../contracts.js';

export interface CodeActionEdit {
  file: string;
  line: number;
  newText: string | null;
}

export interface DiffDocument {
  title: string;
  content: string;
}

export type CodeActionPlan =
  | {
    title: string;
    edits: CodeActionEdit[];
  }
  | {
    title: string;
    diffDoc: DiffDocument;
  };

function copyEdits(edits: readonly CodeActionEdit[]): CodeActionEdit[] {
  return edits.map((edit) => ({ ...edit }));
}

/** Converts an exorcism into a quick-fix edit plan or a diff document plan. */
export function buildCodeAction(exorcism: Exorcism): CodeActionPlan {
  const title = `Exorcise: ${exorcism.title}`;

  if (exorcism.edits.length > 0) {
    return {
      title,
      edits: copyEdits(exorcism.edits)
    };
  }

  return {
    title,
    diffDoc: {
      title,
      content: exorcism.diff
    }
  };
}

export const codeActionForExorcism = buildCodeAction;
