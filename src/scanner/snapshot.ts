/**
 * 스냅샷 정규화와 빌드.
 */
import type { RepoSnapshot, ISODate } from '../contracts.js';
import { normalizePath, isRuleFile } from './paths.js';

/**
 * 스냅샷을 정규화 (불변 — 새 객체 반환).
 */
export function normalizeSnapshot(snapshot: RepoSnapshot): RepoSnapshot {
  // 경로 정규화
  const normalizedFiles = Array.from(
    new Set(
      [
        ...snapshot.files.map(normalizePath),
        // contents에만 있는 파일도 추가
        ...Object.keys(snapshot.contents).map(normalizePath)
      ]
    )
  ).sort();

  // contents 키 정규화
  const normalizedContents: Record<string, string> = {};
  for (const [path, content] of Object.entries(snapshot.contents)) {
    normalizedContents[normalizePath(path)] = content;
  }

  // lastModified 키 정규화, .kiro 파일이 없으면 scannedAt으로 채움
  const normalizedLastModified: Record<string, ISODate> = {};
  for (const [path, date] of Object.entries(snapshot.lastModified)) {
    normalizedLastModified[normalizePath(path)] = date;
  }
  
  // .kiro 파일 중 lastModified에 없는 것은 scannedAt으로 채움
  for (const file of normalizedFiles) {
    if (isRuleFile(file) && !normalizedLastModified[file]) {
      normalizedLastModified[file] = snapshot.scannedAt;
    }
  }

  return {
    name: snapshot.name,
    source: snapshot.source,
    isDemo: snapshot.isDemo,
    scannedAt: snapshot.scannedAt,
    files: normalizedFiles,
    contents: normalizedContents,
    lastModified: normalizedLastModified
  };
}

/**
 * 스냅샷 빌드 (파일 시스템 없이).
 */
export function buildSnapshot(params: {
  name: string;
  source: 'sample' | 'workspace' | 'local';
  isDemo: boolean;
  scannedAt: ISODate;
  files: string[];
  readFile: (path: string) => string | null;
  lastModified?: Record<string, ISODate>;
}): RepoSnapshot {
  const contents: Record<string, string> = {};
  
  // 파일 목록을 먼저 정규화
  const normalizedFiles = params.files.map(normalizePath);
  
  // .kiro/** 와 package.json만 읽음
  for (let i = 0; i < params.files.length; i++) {
    const original = params.files[i];
    const normalized = normalizedFiles[i];
    if (!original || !normalized) continue;
    
    if (normalized.startsWith('.kiro/') || normalized === 'package.json') {
      const content = params.readFile(original);
      if (content !== null) {
        contents[normalized] = content;
      }
    }
  }

  return normalizeSnapshot({
    name: params.name,
    source: params.source,
    isDemo: params.isDemo,
    scannedAt: params.scannedAt,
    files: normalizedFiles,
    contents,
    lastModified: params.lastModified || {}
  });
}
