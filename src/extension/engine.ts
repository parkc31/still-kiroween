import type { RepoSnapshot, ScanFn, ScanResult } from '../contracts.js';
import { scan as scanRepository } from '../scanner/index.js';

export interface ExtensionEngine {
  scan(snapshot: RepoSnapshot): ScanResult;
}

export function createExtensionEngine(scan: ScanFn = scanRepository): ExtensionEngine {
  return { scan };
}
