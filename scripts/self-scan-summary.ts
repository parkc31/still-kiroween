import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RepoSnapshot } from '../src/contracts.js';
import { scan } from '../src/scanner/index.js';

const snapshotPath = resolve(process.cwd(), 'src/samples/still-kiroween.json');
const snapshot = readSnapshot(snapshotPath);
const result = scan(snapshot);

if (result.ghosts.length === 0) {
  console.log('All clear.');
} else {
  for (const ghost of result.ghosts) {
    for (const evidence of ghost.evidence) {
      console.log(`${ghost.ruleFile} | ${evidence.code} | ${evidence.message}`);
    }
  }
}

function readSnapshot(path: string): RepoSnapshot {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read snapshot at ${path}: ${detail}`);
  }

  if (!isRepoSnapshot(parsed)) {
    throw new Error(`Snapshot at ${path} is not a valid RepoSnapshot.`);
  }
  return parsed;
}

function isRepoSnapshot(value: unknown): value is RepoSnapshot {
  if (!isRecord(value)) {
    return false;
  }
  return typeof value.name === 'string'
    && isSnapshotSource(value.source)
    && typeof value.isDemo === 'boolean'
    && typeof value.scannedAt === 'string'
    && isStringArray(value.files)
    && isStringRecord(value.contents)
    && isStringRecord(value.lastModified);
}

function isSnapshotSource(value: unknown): value is RepoSnapshot['source'] {
  return value === 'sample' || value === 'workspace' || value === 'local';
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every(item => typeof item === 'string');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
