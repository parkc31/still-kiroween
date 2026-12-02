import type { AgentInfo, RepoSnapshot, ScanResult } from '../contracts.js';
import { isRuleFile } from '../scanner/paths.js';

function agentIdFromPath(path: string): string {
  const fileName = path.slice(path.lastIndexOf('/') + 1);
  return fileName.replace(/\.(json|md)$/i, '');
}

function fakeAgents(snapshot: RepoSnapshot): AgentInfo[] {
  const agentFiles = snapshot.files.filter(
    (path) => path.startsWith('.kiro/agents/') && /\.(json|md)$/i.test(path)
  );

  if (agentFiles.length === 0) {
    return [{
      id: 'kiro',
      displayName: 'Kiro',
      resources: [],
      isDefault: true
    }];
  }

  return agentFiles.map((path) => {
    const id = agentIdFromPath(path);
    return {
      id,
      displayName: id,
      resources: [],
      isDefault: false
    };
  });
}

export function fakeScan(snapshot: RepoSnapshot): ScanResult {
  return {
    repo: snapshot.name,
    isDemo: snapshot.isDemo,
    scannedAt: snapshot.scannedAt,
    agents: fakeAgents(snapshot),
    ghosts: [],
    healthyRules: snapshot.files.filter(isRuleFile)
  };
}
