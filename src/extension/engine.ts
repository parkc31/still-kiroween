import type { RepoSnapshot, ScanFn, ScanResult } from '../contracts.js';
import { fakeScan } from './fakes.js';

export interface ExtensionEngine {
  scan(snapshot: RepoSnapshot): ScanResult;
}

export function createExtensionEngine(scan: ScanFn = fakeScan): ExtensionEngine {
  return { scan };
}
