import type { GhostKind, ScanResult } from '../contracts.js';

export type DiagnosticSeverity = 'error' | 'warning';

export interface ExtensionDiagnostic {
  file: string;
  line: number;
  severity: DiagnosticSeverity;
  message: string;
}

function severityFor(kind: GhostKind): DiagnosticSeverity {
  return kind === 'wandering' ? 'warning' : 'error';
}

function messageForGhost(message: string | undefined): string {
  return message ?? 'Ghost detected in this rule file.';
}

/** Creates one deterministic editor diagnostic for each detected ghost. */
export function buildDiagnostics(result: ScanResult): ExtensionDiagnostic[] {
  return result.ghosts.map((ghost) => {
    const evidence = ghost.evidence[0];
    return {
      file: ghost.ruleFile,
      line: evidence?.line ?? 0,
      severity: severityFor(ghost.kind),
      message: messageForGhost(evidence?.message)
    };
  });
}

export const diagnosticsForScan = buildDiagnostics;
