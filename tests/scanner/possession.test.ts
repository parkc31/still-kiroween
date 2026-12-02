import { describe, expect, test } from 'vitest';
import type { AgentInfo } from '../../src/contracts.js';
import { resolvePossession } from '../../src/scanner/possession.js';
import { parseAgentRules } from '../../src/scanner/parse/agents.js';
import { parseSteering } from '../../src/scanner/parse/steering.js';
import { makeSnapshot } from './fixtures.js';

const DEFAULT_AGENT: AgentInfo = {
  id: 'kiro',
  displayName: 'Kiro',
  resources: [],
  isDefault: true
};

const API_AGENT: AgentInfo = {
  id: 'api-dev',
  displayName: 'API Developer',
  resources: ['.kiro/steering/api.md'],
  isDefault: false
};

const REVIEW_AGENT: AgentInfo = {
  id: 'reviewer',
  displayName: 'Reviewer',
  resources: [],
  isDefault: false
};

describe('resolvePossession', () => {
  test('possesses agents whose file resources match a steering rule', () => {
    const rule = parseSteering('.kiro/steering/api.md', [
      '---',
      'inclusion: manual',
      '---',
      'Manual API guidance.'
    ].join('\n'));

    expect(resolvePossession([rule], [REVIEW_AGENT, API_AGENT], [])).toEqual(new Map([
      ['.kiro/steering/api.md', ['api-dev']]
    ]));
  });

  test('possesses the default agent for always and matched fileMatch steering', () => {
    const alwaysRule = parseSteering('.kiro/steering/always.md', [
      '---',
      'inclusion: always',
      '---',
      'Always loaded.'
    ].join('\n'));
    const matchedRule = parseSteering('.kiro/steering/types.md', [
      '---',
      'inclusion: fileMatch',
      'fileMatchPattern: src/**/*.ts',
      '---',
      'Types only.'
    ].join('\n'));
    const unmatchedRule = parseSteering('.kiro/steering/styles.md', [
      '---',
      'inclusion: fileMatch',
      'fileMatchPattern: src/**/*.css',
      '---',
      'Styles only.'
    ].join('\n'));

    expect(resolvePossession(
      [unmatchedRule, matchedRule, alwaysRule],
      [DEFAULT_AGENT],
      ['src/main.ts']
    )).toEqual(new Map([
      ['.kiro/steering/always.md', ['kiro']],
      ['.kiro/steering/styles.md', []],
      ['.kiro/steering/types.md', ['kiro']]
    ]));
  });

  test('inherits always steering for custom agents unless settings disable it', () => {
    const rule = parseSteering('.kiro/steering/base.md', [
      '---',
      'inclusion: always',
      '---',
      'Base guidance.'
    ].join('\n'));

    expect(resolvePossession([rule], [DEFAULT_AGENT, REVIEW_AGENT], [])).toEqual(new Map([
      ['.kiro/steering/base.md', ['kiro', 'reviewer']]
    ]));
    expect(resolvePossession([rule], [DEFAULT_AGENT, REVIEW_AGENT], [], true)).toEqual(new Map([
      ['.kiro/steering/base.md', ['kiro']]
    ]));
  });

  test('possesses a legacy-agent rule only with its own character', () => {
    const snapshot = makeSnapshot({
      files: {
        '.kiro/agents/tester.json': JSON.stringify({
          name: 'Tester',
          toolsSettings: { shell: { deniedCommands: ['npm publish.*'] } }
        })
      }
    });
    const [rule] = parseAgentRules(snapshot);

    expect(rule).toBeDefined();
    expect(resolvePossession([rule!], [DEFAULT_AGENT, API_AGENT, REVIEW_AGENT], [])).toEqual(new Map([
      ['.kiro/agents/tester.json', ['tester']]
    ]));
  });
});
