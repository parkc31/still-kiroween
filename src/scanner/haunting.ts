import type { Ghost, GhostKind, Haunting, HauntingAtFn, Stage } from '../contracts.js';
import { daysBetween } from './dates.js';

export const GRACE_DAYS = 7;

const SPREAD_RATE: Readonly<Record<GhostKind, number>> = {
  possessing: 0.022,
  zombie: 0.017,
  wandering: 0
};

const STAGE_ORDER: Readonly<Record<Stage, number>> = {
  cute: 0,
  suspicious: 1,
  scary: 2
};

/** Calculates deterministic haunting severity for a ghost on a supplied date. */
export const hauntingAt: HauntingAtFn = (ghost, today) => {
  const daysNeglected = Math.max(0, daysBetween(ghost.since, today));
  const spread = calculateSpread(ghost.kind, daysNeglected);
  const stage = capStage(stageFor(ghost.kind, daysNeglected, spread), ghost.maxStage);

  return {
    ghostId: ghost.id,
    stage,
    daysNeglected,
    spread,
    final: spread >= 1
  };
};

function calculateSpread(kind: GhostKind, daysNeglected: number): number {
  if (daysNeglected <= GRACE_DAYS) {
    return 0;
  }

  const spread = (daysNeglected - GRACE_DAYS) * SPREAD_RATE[kind];
  return roundToFourDecimals(Math.min(1, spread));
}

function stageFor(kind: GhostKind, daysNeglected: number, spread: number): Stage {
  if (kind === 'wandering') {
    return daysNeglected <= GRACE_DAYS ? 'cute' : 'suspicious';
  }
  if (spread === 0) {
    return 'cute';
  }
  return spread < 0.3 ? 'suspicious' : 'scary';
}

function capStage(stage: Stage, maxStage: Stage): Stage {
  return STAGE_ORDER[stage] > STAGE_ORDER[maxStage] ? maxStage : stage;
}

function roundToFourDecimals(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}
