/**
 * 테스트용 스냅샷 빌더.
 */
import type { RepoSnapshot, ISODate } from '../../src/contracts.js';
import { buildSnapshot } from '../../src/scanner/snapshot.js';

/**
 * 테스트용 스냅샷 빌더.
 */
export function makeSnapshot(params: {
  name?: string;
  source?: 'sample' | 'workspace' | 'local';
  isDemo?: boolean;
  scannedAt?: ISODate;
  files?: Record<string, string>;
  lastModified?: Record<string, ISODate>;
}): RepoSnapshot {
  const files = params.files || {};
  const fileList = Object.keys(files);
  
  return buildSnapshot({
    name: params.name || 'test-repo',
    source: params.source || 'sample',
    isDemo: params.isDemo ?? false,
    scannedAt: params.scannedAt || '2024-01-01',
    files: fileList,
    readFile: (path: string) => files[path] || null,
    lastModified: params.lastModified
  });
}
