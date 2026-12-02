export interface HeaderProps {
  hauntedPercent: number;
  isDemo: boolean;
  isFinalStage: boolean;
}

export function renderHeader(props: HeaderProps): string {
  const hauntedPercent = formatPercent(props.hauntedPercent);
  const demoBadge = props.isDemo ? '<span class="demo-badge">Demo</span>' : '';
  const finalNotice = props.isFinalStage
    ? '<p class="panel-header__final" role="status">The whole office is rotting</p>'
    : '';

  return `<header class="panel-header">
    <h1 class="visually-hidden">Still Kiroween</h1>
    <p class="panel-header__status">STILL KIROWEEN · ${hauntedPercent}% haunted</p>
    ${demoBadge}
    ${finalNotice}
  </header>`;
}

function formatPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.min(100, Math.max(0, value)));
}
