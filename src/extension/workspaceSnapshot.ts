import type { ISODate, RepoSnapshot } from '../contracts.js';
import { normalizePath } from '../scanner/paths.js';

export const MAX_WORKSPACE_FILES = 20_000;

export interface WorkspaceSnapshotParams {
  fileList: string[];
  readFile: (path: string) => string | null;
  dateOf: (path: string) => ISODate | null | undefined;
  today: ISODate;
  name?: string;
}

function isIncludedWorkspaceFile(path: string): boolean {
  if (path === '.gitignore') return false;
  if (path === 'node_modules' || path.startsWith('node_modules/')) return false;
  if (path === 'dist' || path.startsWith('dist/')) return false;
  return true;
}

function collectFiles(fileList: string[]): string[] {
  return Array.from(
    new Set(fileList.map(normalizePath).filter(isIncludedWorkspaceFile))
  )
    .sort()
    .slice(0, MAX_WORKSPACE_FILES);
}

function isSnapshotContentFile(path: string): boolean {
  return path.startsWith('.kiro/') || path === 'package.json';
}

function collectContents(
  files: string[],
  readFile: (path: string) => string | null
): Record<string, string> {
  return files.reduce<Record<string, string>>((contents, path) => {
    if (!isSnapshotContentFile(path)) return contents;
    const content = readFile(path);
    return content === null ? contents : { ...contents, [path]: content };
  }, {});
}

function collectDates(
  files: string[],
  dateOf: (path: string) => ISODate | null | undefined
): Record<string, ISODate> {
  return files.reduce<Record<string, ISODate>>((dates, path) => {
    if (!path.startsWith('.kiro/')) return dates;
    const date = dateOf(path);
    return date ? { ...dates, [path]: date } : dates;
  }, {});
}

export function buildWorkspaceSnapshot({
  fileList,
  readFile,
  dateOf,
  today,
  name = 'workspace'
}: WorkspaceSnapshotParams): RepoSnapshot {
  const files = collectFiles(fileList);

  return {
    name,
    source: 'workspace',
    isDemo: false,
    scannedAt: today,
    files,
    contents: collectContents(files, readFile),
    lastModified: collectDates(files, dateOf)
  };
}
