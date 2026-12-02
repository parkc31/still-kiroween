import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { RunStatus } from '../contracts.js';

const JSON_FILE_PATTERN = /\.json$/i;
const RUN_STATES = new Set<RunStatus['state']>([
  'working',
  'done',
  'blocked',
  'waiting',
  'idle',
  'stopped'
]);

export interface RunsReaderOptions {
  runsDirectory: string;
  readDirectory?: (path: string) => readonly string[];
  readFile?: (path: string) => string;
}

export interface RunsReader {
  read(): RunStatus[];
}

function defaultReadDirectory(path: string): readonly string[] {
  try {
    return readdirSync(path, { encoding: 'utf8' });
  } catch {
    return [];
  }
}

function defaultReadFile(path: string): string {
  return readFileSync(path, 'utf8');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isRunState(value: unknown): value is RunStatus['state'] {
  return typeof value === 'string' && RUN_STATES.has(value as RunStatus['state']);
}

function hasRunStatusShape(value: unknown): value is RunStatus {
  if (!isRecord(value)) return false;

  return isNonEmptyString(value.runId)
    && isNonEmptyString(value.spec)
    && isNonEmptyString(value.agent)
    && isNonEmptyString(value.model)
    && isRunState(value.state)
    && isNullableString(value.task)
    && isNonNegativeInteger(value.iteration)
    && isNonNegativeInteger(value.tasksDone)
    && isNonNegativeInteger(value.tasksTotal)
    && isNonEmptyString(value.startedAt)
    && isNonEmptyString(value.updatedAt);
}

/** Parses one runner file and ignores malformed JSON or incomplete status objects. */
export function parseRunStatusJson(content: string): RunStatus | null {
  try {
    const value: unknown = JSON.parse(content);
    return isRecord(value) && hasRunStatusShape(value) ? value : null;
  } catch {
    return null;
  }
}

/** Parses an unknown value when callers already decoded the JSON document. */
export function parseRunStatus(value: unknown): RunStatus | null {
  return isRecord(value) && hasRunStatusShape(value) ? value : null;
}

function readFileStatus(
  directory: string,
  fileName: string,
  readFile: (path: string) => string
): RunStatus | null {
  try {
    return parseRunStatusJson(readFile(join(directory, fileName)));
  } catch {
    return null;
  }
}

function listJsonFiles(
  directory: string,
  readDirectory: (path: string) => readonly string[]
): string[] {
  try {
    return [...readDirectory(directory)]
      .filter((fileName) => JSON_FILE_PATTERN.test(fileName))
      .sort((left, right) => left.localeCompare(right));
  } catch {
    return [];
  }
}

/** Reads valid JSON runner states in stable filename order. Invalid files are skipped. */
export function readRunStatuses(
  directory: string,
  readDirectory: (path: string) => readonly string[] = defaultReadDirectory,
  readFile: (path: string) => string = defaultReadFile
): RunStatus[] {
  const fileNames = listJsonFiles(directory, readDirectory);

  return fileNames.reduce<RunStatus[]>((statuses, fileName) => {
    const status = readFileStatus(directory, fileName, readFile);
    return status === null ? statuses : [...statuses, status];
  }, []);
}

/** Creates the small filesystem boundary used by the extension host and tests. */
export function createRunsReader({
  runsDirectory,
  readDirectory = defaultReadDirectory,
  readFile = defaultReadFile
}: RunsReaderOptions): RunsReader {
  return {
    read: () => readRunStatuses(runsDirectory, readDirectory, readFile)
  };
}
