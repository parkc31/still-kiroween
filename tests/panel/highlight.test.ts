import { describe, expect, it } from 'vitest';
import type { Ghost } from '../../src/contracts';
import { highlightAgent } from '../../src/panel/highlight';

class FakeElement {
  readonly classes = new Set<string>();
  readonly classList = {
    add: (name: string) => this.classes.add(name),
    remove: (name: string) => this.classes.delete(name),
  };
  readonly offsetWidth = 1;
  constructor(readonly dataset: Record<string, string>) {}
  addEventListener(): void {}
}

function fakeRoot(ghostRows: FakeElement[], agentRows: FakeElement[]): ParentNode {
  return {
    querySelectorAll: (selector: string) => (selector.startsWith('.ghost-row') ? ghostRows : agentRows),
  } as unknown as ParentNode;
}

function ghost(id: string, possesses: string[]): Ghost {
  return { id, ruleFile: `${id}.md`, kind: 'possessing', evidence: [], maxStage: 'scary', possesses, since: '2026-10-01' };
}

describe('agent highlight', () => {
  it('flashes only the clicked agent row and the ghost rows that possess it', () => {
    const ghostRows = [new FakeElement({ ghostId: 'a' }), new FakeElement({ ghostId: 'b' }), new FakeElement({ ghostId: 'c' })];
    const agentRows = [new FakeElement({ agentId: 'api-dev' }), new FakeElement({ agentId: 'tester' })];
    highlightAgent(fakeRoot(ghostRows, agentRows), [ghost('a', ['api-dev']), ghost('b', ['tester']), ghost('c', ['api-dev', 'tester'])], 'api-dev');

    expect(ghostRows.map((row) => row.classes.has('is-linked'))).toEqual([true, false, true]);
    expect(agentRows.map((row) => row.classes.has('is-linked'))).toEqual([true, false]);
  });
});
