import type { RepoSnapshot } from '../contracts';
import { fakeSnapshot } from '../panel/fakes';

export interface DemoSample {
  id: string;
  label: string;
  snapshot: RepoSnapshot;
}

const christmasReadySnapshot: RepoSnapshot = {
  ...fakeSnapshot,
  name: 'christmas-ready',
  isDemo: false,
  files: ['.kiro/steering/testing.md'],
  contents: {
    '.kiro/steering/testing.md': 'Run the test suite before committing.',
  },
  lastModified: {
    '.kiro/steering/testing.md': fakeSnapshot.scannedAt,
  },
};

const registeredSamples: readonly DemoSample[] = [
  { id: 'haunted-demo', label: 'Haunted demo', snapshot: fakeSnapshot },
  { id: 'christmas-ready', label: 'Christmas ready', snapshot: christmasReadySnapshot },
];

/** Built-in snapshots available before main-branch scanner integration. */
export const demoSamples: readonly DemoSample[] = registeredSamples.map(copySample);

export function findDemoSample(id: string): DemoSample | null {
  const sample = demoSamples.find((candidate) => candidate.id === id);
  return sample === undefined ? null : copySample(sample);
}

function copySample(sample: DemoSample): DemoSample {
  return {
    ...sample,
    snapshot: {
      ...sample.snapshot,
      files: [...sample.snapshot.files],
      contents: { ...sample.snapshot.contents },
      lastModified: { ...sample.snapshot.lastModified },
    },
  };
}
