/**
 * 경로 정규화와 glob 매칭.
 */
import picomatch from 'picomatch';
import type { RepoSnapshot } from '../contracts.js';

/**
 * 경로를 POSIX 상대 경로로 정규화 (루트 기준, 앞의 ./ 제거).
 */
export function normalizePath(path: string): string {
  // 백슬래시를 슬래시로
  let p = path.replace(/\\/g, '/');
  // 중복 슬래시 제거
  p = p.replace(/\/+/g, '/');
  // 앞의 ./ 제거
  while (p.startsWith('./')) {
    p = p.slice(2);
  }
  // 절대 경로는 그대로 (다른 곳에서 처리)
  return p;
}

/**
 * 경로가 .kiro 규칙 파일인지 판정.
 */
export function isRuleFile(path: string): boolean {
  return (
    path.startsWith('.kiro/steering/') ||
    path.startsWith('.kiro/hooks/') ||
    path.startsWith('.kiro/agents/')
  );
}

/**
 * 패턴 중 하나라도 경로와 맞는지 검사 (picomatch, dot: true).
 * 패턴이 `/`를 포함하지 않으면 basename 매칭도 허용.
 */
export function globMatchAny(path: string, patterns: string[]): boolean {
  if (patterns.length === 0) return false;

  for (const pattern of patterns) {
    const matcher = picomatch(pattern, { dot: true });
    if (matcher(path)) return true;

    // basename 매칭: 패턴에 슬래시가 없으면 **/패턴으로도 시도
    if (!pattern.includes('/')) {
      const basenameMatcher = picomatch(`**/${pattern}`, { dot: true });
      if (basenameMatcher(path)) return true;
    }
  }

  return false;
}

/**
 * 경로가 존재하는지 검사 (파일 또는 디렉터리 접두사).
 */
export function pathExists(path: string, snapshot: RepoSnapshot): boolean {
  const normalized = normalizePath(path);
  
  // 파일로 정확히 존재
  if (snapshot.files.includes(normalized)) return true;
  
  // 디렉터리 접두사로 존재 (경로가 /로 끝나거나 그 접두사로 시작하는 파일이 있음)
  if (normalized.endsWith('/')) {
    return snapshot.files.some(f => f.startsWith(normalized));
  }
  
  // 경로에 확장자가 없으면 디렉터리일 수도
  const hasExtension = /\.[a-z0-9]+$/i.test(normalized);
  if (!hasExtension) {
    const prefix = normalized + '/';
    if (snapshot.files.some(f => f.startsWith(prefix))) return true;
  }
  
  return false;
}
