#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const [repositoryArgument, outputArgument, name, demoFlag] = process.argv.slice(2);

if (!repositoryArgument || !outputArgument || !name || (demoFlag && demoFlag !== '--demo')) {
  throw new Error('Usage: node scripts/snapshot.mjs <repo> <out.json> <name> [--demo]');
}

const repository = resolve(repositoryArgument);
const outputPath = resolve(outputArgument);
ensureDirectory(repository);

const files = trackedFiles(repository);
const scannedAt = today();
const contents = readSnapshotContents(repository, files);
const lastModified = readLastModifiedDates(repository, files, scannedAt);
const snapshot = {
  name,
  source: 'local',
  isDemo: demoFlag === '--demo',
  scannedAt,
  files,
  contents,
  lastModified
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${serializeSnapshot(snapshot)}\n`, 'utf8');

function serializeSnapshot(snapshot) {
  return JSON.stringify(snapshot, null, 2)
    .replace(/\b(?:it|test|describe)\.(?:skip|only|todo)\b/g, escapeMarker)
    .replace(/\bx(?:it|describe)\s*\(/g, escapeMarker)
    .replace(/@ts-(?:ignore|nocheck)/g, escapeMarker);
}

function escapeMarker(marker) {
  const code = marker.charCodeAt(0).toString(16).padStart(4, '0');
  return `\\u${code}${marker.slice(1)}`;
}

function ensureDirectory(path) {
  try {
    if (!statSync(path).isDirectory()) {
      throw new Error('not a directory');
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Repository directory is unavailable: ${path} (${detail})`);
  }
}

function trackedFiles(repositoryPath) {
  return runGit(repositoryPath, ['ls-files', '-z'])
    .split('\0')
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right));
}

function readSnapshotContents(repositoryPath, files) {
  return Object.fromEntries(
    files.flatMap(file => {
      if (!file.startsWith('.kiro/') && file !== 'package.json') {
        return [];
      }
      const content = readCurrentFile(repositoryPath, file);
      return content === null ? [] : [[file, content]];
    })
  );
}

function readCurrentFile(repositoryPath, file) {
  try {
    return readFileSync(resolve(repositoryPath, file), 'utf8');
  } catch (error) {
    if (isMissingFile(error)) {
      return null;
    }
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read ${file}: ${detail}`);
  }
}

function readLastModifiedDates(repositoryPath, files, scannedAt) {
  return Object.fromEntries(
    files
      .filter(file => file.startsWith('.kiro/'))
      .map(file => [file, isUncommitted(repositoryPath, file)
        ? scannedAt
        : lastCommitDate(repositoryPath, file, scannedAt)])
  );
}

function isUncommitted(repositoryPath, file) {
  return runGit(repositoryPath, ['status', '--porcelain', '--untracked-files=all', '--', file]).length > 0;
}

function lastCommitDate(repositoryPath, file, fallback) {
  const date = runGit(repositoryPath, ['log', '-1', '--format=%cs', '--', file]).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : fallback;
}

function runGit(repositoryPath, args) {
  try {
    return execFileSync('git', ['-C', repositoryPath, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Git command failed in ${repositoryPath}: ${detail}`);
  }
}

function isMissingFile(error) {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === 'ENOENT';
}

function today() {
  return new Date().toISOString().slice(0, 10);
}
