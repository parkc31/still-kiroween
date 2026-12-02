import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const workspaceRoot = resolve(process.cwd());
const pluginPath = resolve(workspaceRoot, 'power/plugin.json');
const skillPath = resolve(workspaceRoot, 'power/skills/exorcise-stale-rules/SKILL.md');
const REQUIRED_V1_TRIGGERS = [
  'SessionStart',
  'Stop',
  'UserPromptSubmit',
  'PreToolUse',
  'PostToolUse',
  'PostFileCreate',
  'PostFileSave',
  'PostFileDelete',
  'PreTaskExec',
  'PostTaskExec'
];
const EVIDENCE_CODES = ['dead-path', 'legacy-hook', 'legacy-agent', 'zero-match', 'broken-hook'];

describe('Still Kiroween power', () => {
  test('declares the required Agent Plugin metadata and practical keywords', () => {
    const plugin = JSON.parse(readFileSync(pluginPath, 'utf8')) as Record<string, unknown>;

    expect(plugin).toMatchObject({
      $schema: expect.any(String),
      name: expect.any(String),
      version: expect.any(String),
      description: expect.any(String),
      author: { name: expect.any(String) },
      repository: expect.any(String),
      license: 'MIT'
    });
    expect(plugin.$schema).toBe('https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
    expect(plugin.repository).toBe('https://github.com/<owner>/still-kiroween');
    expect(Array.isArray(plugin.keywords)).toBe(true);
    expect(plugin.keywords).toHaveLength(7);
    expect(plugin.keywords).toEqual(expect.arrayContaining([
      'stale steering',
      'kiro cleanup',
      'haunted rules',
      'exorcise',
      'migrate hooks',
      'upgrade-agent'
    ]));
  });

  test('provides English front matter and manual guidance for every evidence code', () => {
    const skill = readFileSync(skillPath, 'utf8');

    expect(skill).toMatch(/^---\nname: exorcise-stale-rules\ndescription: .+\n---\n/m);
    expect(skill).toContain('Do not run a scanner or execute project code.');
    expect(skill).toContain('GRACE_DAYS = 7');
    expect(skill).toContain('**Find it.**');
    expect(skill).toContain('**Why it is risky.**');
    expect(skill).toContain('**Fix it.**');
    expect(skill).toContain('**Example.**');

    for (const evidenceCode of EVIDENCE_CODES) {
      expect(skill).toMatch(new RegExp(`## ${evidenceCode}`));
    }
    for (const trigger of REQUIRED_V1_TRIGGERS) {
      expect(skill).toContain(trigger);
    }
  });
});
