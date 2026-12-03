import type { Exorcism, Ghost, RepoSnapshot, ScanFn, ScanResult } from '../contracts.js';
import { exorcise as exorciseGhost } from '../scanner/exorcise.js';
import { scan as scanRepository } from '../scanner/index.js';
export interface ExtensionEngine {
  scan(snapshot: RepoSnapshot): ScanResult;
  exorcise(ghost: Ghost, snapshot: RepoSnapshot): Exorcism;
}
export function createExtensionEngine(scan: ScanFn = scanRepository): ExtensionEngine {
  return { scan, exorcise: exorciseGhost };
}
