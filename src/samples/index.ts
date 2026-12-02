import type { RepoSnapshot } from '../contracts';
import hauntedDemoData from './haunted-demo.json';
import stillKiroweenData from './still-kiroween.json';

export interface DemoSample {
  id: string;
  label: string;
  snapshot: RepoSnapshot;
}

const hauntedDemoSnapshot: RepoSnapshot = {
  name: hauntedDemoData.name,
  source: 'local',
  isDemo: hauntedDemoData.isDemo,
  scannedAt: hauntedDemoData.scannedAt,
  files: [...hauntedDemoData.files],
  contents: { ...hauntedDemoData.contents },
  lastModified: { ...hauntedDemoData.lastModified },
};

const stillKiroweenSnapshot: RepoSnapshot = {
  name: stillKiroweenData.name,
  source: 'local',
  isDemo: stillKiroweenData.isDemo,
  scannedAt: stillKiroweenData.scannedAt,
  files: [...stillKiroweenData.files],
  contents: { ...stillKiroweenData.contents } as Record<string, string>,
  lastModified: { ...stillKiroweenData.lastModified } as Record<string, string>,
};

const christmasReadySnapshot: RepoSnapshot = {
  name: 'christmas-ready',
  source: 'sample',
  isDemo: false,
  scannedAt: hauntedDemoSnapshot.scannedAt,
  files: ['.kiro/steering/testing.md'],
  contents: {
    '.kiro/steering/testing.md': 'Run the test suite before committing.',
  },
  lastModified: {
    '.kiro/steering/testing.md': hauntedDemoSnapshot.scannedAt,
  },
};

const registeredSamples: readonly DemoSample[] = [
  { id: 'haunted-demo', label: 'Haunted demo', snapshot: hauntedDemoSnapshot },
  { id: 'christmas-ready', label: 'Christmas ready', snapshot: christmasReadySnapshot },
  { id: 'still-kiroween', label: 'This repository (dogfood)', snapshot: stillKiroweenSnapshot },
];

/** Built-in snapshots available to the web demo. */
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
