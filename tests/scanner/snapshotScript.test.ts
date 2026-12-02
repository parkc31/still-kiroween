import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { RepoSnapshot } from '../../src/contracts.js';

const temporaryDirectories: string[] = [];
const workspaceRoot = resolve(process.cwd());
const snapshotScript = resolve(workspaceRoot, 'scripts/snapshot.mjs');

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('snapshot script', () => {
  it('writes a RepoSnapshot for this tracked repository', () => {
    const outputDirectory = mkdtempSync(join(tmpdir(), 'still-kiroween-snapshot-'));
    temporaryDirectories.push(outputDirectory);
    const outputPath = join(outputDirectory, 'snapshot.json');

    execFileSync(process.execPath, [snapshotScript, workspaceRoot, outputPath, 'script-test', '--demo'], {
      encoding: 'utf8'
    });

    const snapshot = JSON.parse(readFileSync(outputPath, 'utf8')) as RepoSnapshot;

    expect(snapshot).toMatchObject({
      name: 'script-test',
      source: 'local',
      isDemo: true
    });
    expect(snapshot.scannedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(snapshot.files).toContain('package.json');
    expect(snapshot.files.some(file => file.startsWith('.kiro/'))).toBe(true);
    expect(snapshot.contents['package.json']).toContain('still-kiroween');

    const trackedKiroFile = snapshot.files.find(file => file.startsWith('.kiro/'));
    expect(trackedKiroFile).toBeDefined();
    expect(snapshot.contents[trackedKiroFile as string]).toEqual(expect.any(String));
    expect(snapshot.lastModified[trackedKiroFile as string]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
