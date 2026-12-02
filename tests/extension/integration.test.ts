import { describe, expect, test } from 'vitest';
import { demoSamples } from '../../src/samples/index.js';
import { buildDiagnostics } from '../../src/extension/diagnostics.js';
import { createExtensionEngine } from '../../src/extension/engine.js';

const hauntedDemo = demoSamples.find(sample => sample.id === 'haunted-demo');

if (hauntedDemo === undefined) {
  throw new Error('The haunted-demo sample is required for extension integration tests.');
}

describe('extension engine integration', () => {
  test('scans the haunted demo and exposes one diagnostic per ghost', () => {
    const result = createExtensionEngine().scan(hauntedDemo.snapshot);
    const diagnostics = buildDiagnostics(result);

    expect(result.isDemo).toBe(true);
    expect(result.ghosts).toHaveLength(5);
    expect(diagnostics).toHaveLength(5);
    expect(new Set(diagnostics.map(diagnostic => diagnostic.file))).toEqual(new Set([
      '.kiro/agents/tester.json',
      '.kiro/hooks/lint-on-save.json',
      '.kiro/hooks/security-review.kiro.hook',
      '.kiro/steering/api-style.md',
      '.kiro/steering/code-style.md'
    ]));
  });
});
