import * as fc from 'fast-check';
import type { Ghost, GhostKind, RepoSnapshot, Stage } from '../../src/contracts.js';

const BASE_DATE_MS = Date.UTC(2026, 0, 1);
const DAY_MS = 24 * 60 * 60 * 1_000;

const sourceArbitrary = fc.constantFrom<'sample' | 'workspace' | 'local'>(
  'sample',
  'workspace',
  'local'
);
const stageArbitrary = fc.constantFrom<Stage>('cute', 'suspicious', 'scary');
const kindArbitrary = fc.constantFrom<GhostKind>('possessing', 'zombie', 'wandering');

export const dayOffsetArbitrary = fc.integer({ min: 0, max: 1_000 });

export const ghostArbitrary = fc.record({
  kind: kindArbitrary,
  maxStage: stageArbitrary,
  sinceOffset: dayOffsetArbitrary,
  id: fc.integer({ min: 0, max: 10_000 })
}).map(({ kind, maxStage, sinceOffset, id }): Ghost => ({
  id: `ghost-${id}`,
  ruleFile: `.kiro/steering/rule-${id}.md`,
  kind,
  evidence: [],
  maxStage,
  possesses: [],
  since: isoDate(sinceOffset)
}));

export const snapshotArbitrary = fc.record({
  source: sourceArbitrary,
  isDemo: fc.boolean(),
  scannedAtOffset: dayOffsetArbitrary,
  includesMatchingFile: fc.boolean(),
  includesDeadPath: fc.boolean(),
  includesLegacyAgent: fc.boolean()
}).map(config => createSnapshot(config));

export const fileMatchPairArbitrary = fc.constantFrom(
  { pattern: '**/*.ts', matchingFile: 'src/live.ts' },
  { pattern: 'src/api/**', matchingFile: 'src/api/users.ts' },
  { pattern: '*.json', matchingFile: 'config/settings.json' }
);

export function isoDate(dayOffset: number): string {
  return new Date(BASE_DATE_MS + dayOffset * DAY_MS).toISOString().slice(0, 10);
}

function createSnapshot(config: {
  source: 'sample' | 'workspace' | 'local';
  isDemo: boolean;
  scannedAtOffset: number;
  includesMatchingFile: boolean;
  includesDeadPath: boolean;
  includesLegacyAgent: boolean;
}): RepoSnapshot {
  const steeringPath = '.kiro/steering/generated.md';
  const steeringBody = config.includesDeadPath ? 'Read `src/missing.ts`.' : 'Read `src/live.ts`.';
  const contents: Record<string, string> = {
    [steeringPath]: [
      '---',
      'inclusion: fileMatch',
      'fileMatchPattern: "**/*.ts"',
      '---',
      steeringBody
    ].join('\n')
  };

  if (config.includesMatchingFile) {
    contents['src/live.ts'] = '';
  } else {
    contents['docs/readme.md'] = '';
  }
  if (config.includesLegacyAgent) {
    contents['.kiro/agents/generated.json'] = JSON.stringify({
      toolsSettings: { shell: { deniedCommands: ['npm publish.*'] } }
    });
  }

  return {
    name: 'generated-repo',
    source: config.source,
    isDemo: config.isDemo,
    scannedAt: isoDate(config.scannedAtOffset),
    files: Object.keys(contents),
    contents,
    lastModified: {
      [steeringPath]: isoDate(Math.max(0, config.scannedAtOffset - 1))
    }
  };
}
