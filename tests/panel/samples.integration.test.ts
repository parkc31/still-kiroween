import { scan } from '../../src/panel/engine';
import { findDemoSample } from '../../src/samples';

describe('haunted demo snapshot integration', () => {
  it('scans the generated demo repository with all five ghost types', () => {
    const sample = findDemoSample('haunted-demo');

    expect(sample).not.toBeNull();
    const result = scan(sample!.snapshot);

    expect(result).toMatchObject({
      repo: 'north-pole/gift-tracker',
      isDemo: true,
    });
    expect(result.agents.map((agent) => agent.id)).toEqual(['api-dev', 'planner', 'tester']);
    expect(result.ghosts.map((ghost) => ({
      ruleFile: ghost.ruleFile,
      code: ghost.evidence[0]?.code,
      kind: ghost.kind,
      maxStage: ghost.maxStage,
      possesses: ghost.possesses,
    }))).toEqual([
      {
        ruleFile: '.kiro/agents/tester.json',
        code: 'legacy-agent',
        kind: 'zombie',
        maxStage: 'suspicious',
        possesses: ['tester'],
      },
      {
        ruleFile: '.kiro/hooks/lint-on-save.json',
        code: 'broken-hook',
        kind: 'wandering',
        maxStage: 'suspicious',
        possesses: [],
      },
      {
        ruleFile: '.kiro/hooks/security-review.kiro.hook',
        code: 'legacy-hook',
        kind: 'zombie',
        maxStage: 'scary',
        possesses: [],
      },
      {
        ruleFile: '.kiro/steering/api-style.md',
        code: 'zero-match',
        kind: 'wandering',
        maxStage: 'suspicious',
        possesses: ['api-dev'],
      },
      {
        ruleFile: '.kiro/steering/code-style.md',
        code: 'dead-path',
        kind: 'possessing',
        maxStage: 'scary',
        possesses: ['api-dev', 'planner', 'tester'],
      },
    ]);
    expect(result.healthyRules).toEqual([
      '.kiro/agents/api-dev.json',
      '.kiro/agents/planner.json',
      '.kiro/steering/design.md',
      '.kiro/steering/testing.md',
    ]);
  });
});
