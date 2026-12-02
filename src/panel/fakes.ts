import type {
  CreateSceneFn,
  ExorciseFn,
  Ghost,
  HauntingAtFn,
  RepoSnapshot,
  ScanFn,
  SceneHandle,
} from '../contracts';

const FAKE_SCANNED_AT = '2026-11-01';
const GRACE_DAYS = 7;
const POSSESSING_SPREAD_PER_DAY = 0.022;
const ZOMBIE_SPREAD_PER_DAY = 0.017;

export const fakeSnapshot: RepoSnapshot = {
  name: 'north-pole/gift-tracker',
  source: 'sample',
  isDemo: true,
  scannedAt: FAKE_SCANNED_AT,
  files: [
    '.kiro/agents/api-dev.json',
    '.kiro/agents/tester.json',
    '.kiro/steering/code-style.md',
    '.kiro/steering/testing.md',
    '.kiro/hooks/security-review.kiro.hook',
  ],
  contents: {
    '.kiro/agents/api-dev.json': '{"name":"API Dev"}',
    '.kiro/agents/tester.json': '{"name":"Tester"}',
    '.kiro/steering/code-style.md': 'Follow `docs/missing-style.md`.',
    '.kiro/steering/testing.md': 'Run the test suite before committing.',
    '.kiro/hooks/security-review.kiro.hook': '{"enabled":true}',
  },
  lastModified: {
    '.kiro/agents/api-dev.json': FAKE_SCANNED_AT,
    '.kiro/agents/tester.json': FAKE_SCANNED_AT,
    '.kiro/steering/code-style.md': FAKE_SCANNED_AT,
    '.kiro/steering/testing.md': FAKE_SCANNED_AT,
    '.kiro/hooks/security-review.kiro.hook': FAKE_SCANNED_AT,
  },
};

const fakeGhosts: readonly Ghost[] = [
  {
    id: 'fake-dead-path',
    ruleFile: '.kiro/steering/code-style.md',
    kind: 'possessing',
    evidence: [{
      code: 'dead-path',
      message: 'This steering rule points to a missing file.',
      line: 1,
      excerpt: 'Follow `docs/missing-style.md`.',
    }],
    maxStage: 'scary',
    possesses: ['kiro', 'api-dev', 'tester'],
    since: FAKE_SCANNED_AT,
  },
  {
    id: 'fake-legacy-hook',
    ruleFile: '.kiro/hooks/security-review.kiro.hook',
    kind: 'zombie',
    evidence: [{
      code: 'legacy-hook',
      message: 'This enabled hook uses the retired Kiro hook format.',
      excerpt: '"enabled":true',
    }],
    maxStage: 'scary',
    possesses: [],
    since: FAKE_SCANNED_AT,
  },
];

export const fakeScan: ScanFn = (snapshot) => ({
  repo: snapshot.name,
  isDemo: snapshot.isDemo,
  scannedAt: snapshot.scannedAt,
  agents: [
    { id: 'kiro', displayName: 'Kiro', resources: [], isDefault: true },
    { id: 'api-dev', displayName: 'API Dev', resources: [], isDefault: false },
    { id: 'tester', displayName: 'Tester', resources: [], isDefault: false },
  ],
  ghosts: snapshot.name === 'christmas-ready' ? [] : fakeGhosts.map(copyGhost),
  healthyRules: ['.kiro/steering/testing.md'],
});

export const fakeHauntingAt: HauntingAtFn = (ghost, today) => {
  const daysNeglected = daysBetween(ghost.since, today);
  const spread = calculateSpread(ghost, daysNeglected);
  const stage = calculateStage(ghost, daysNeglected, spread);

  return {
    ghostId: ghost.id,
    stage,
    daysNeglected,
    spread,
    final: spread >= 1,
  };
};

export const fakeExorcise: ExorciseFn = (ghost) => ({
  ghostId: ghost.id,
  title: `Exorcise ${ghost.ruleFile}`,
  diff: `--- a/${ghost.ruleFile}\n+++ b/${ghost.ruleFile}\n@@\n- Remove the haunted rule.`,
  note: 'This is a demo fix. Review the suggested change before applying it.',
  edits: [{ file: ghost.ruleFile, line: ghost.evidence[0]?.line ?? 1, newText: null }],
});

export const createFakeScene: CreateSceneFn = (_canvas) => createNoopScene();

function copyGhost(ghost: Ghost): Ghost {
  return {
    ...ghost,
    evidence: ghost.evidence.map((evidence) => ({ ...evidence })),
    possesses: [...ghost.possesses],
  };
}

function calculateSpread(ghost: Ghost, daysNeglected: number): number {
  if (ghost.kind === 'wandering' || daysNeglected <= GRACE_DAYS) return 0;

  const rate = ghost.kind === 'possessing'
    ? POSSESSING_SPREAD_PER_DAY
    : ZOMBIE_SPREAD_PER_DAY;
  return Math.min(1, (daysNeglected - GRACE_DAYS) * rate);
}

function calculateStage(ghost: Ghost, daysNeglected: number, spread: number): Ghost['maxStage'] {
  if (ghost.kind === 'wandering') return daysNeglected <= GRACE_DAYS ? 'cute' : 'suspicious';
  if (spread === 0) return 'cute';
  return spread < 0.3 ? 'suspicious' : 'scary';
}

function daysBetween(since: string, today: string): number {
  const sinceTime = Date.parse(`${since}T00:00:00Z`);
  const todayTime = Date.parse(`${today}T00:00:00Z`);
  const millisecondsPerDay = 24 * 60 * 60 * 1000;

  if (Number.isNaN(sinceTime) || Number.isNaN(todayTime)) return 0;
  return Math.max(0, Math.floor((todayTime - sinceTime) / millisecondsPerDay));
}

function createNoopScene(): SceneHandle {
  return {
    update: () => undefined,
    onGhostClick: () => undefined,
    onAgentClick: () => undefined,
    getStats: () => ({ hauntedRatio: 0 }),
    destroy: () => undefined,
  };
}
