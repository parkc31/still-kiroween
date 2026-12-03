const GHOST_TYPES = [
  ['dead-path', 'A steering file points to a relative file path that does not exist.'],
  ['legacy-hook', 'An enabled pre-1.0 <code>.kiro.hook</code> file will need migration to the current hook format.'],
  ['legacy-agent', 'An agent profile still contains obsolete <code>toolsSettings</code> or <code>allowedTools</code>; an old deny rule may no longer protect a command.'],
  ['zero-match', 'A <code>fileMatch</code> steering pattern matches no files, so the rule never loads.'],
  ['broken-hook', 'A v1 hook points to a script that does not exist.'],
] as const;

/** Renders the compact field guide beside the web demo stage. */
export function renderStageGuide(): string {
  return `<aside class="stage-guide" aria-label="Web demo guide">
    <section class="stage-guide__section" aria-labelledby="stage-how-heading">
      <h2 id="stage-how-heading">How to use</h2>
      <ol class="stage-guide__steps">
        <li><span>Choose a sample repository.</span></li>
        <li><span>Click a ghost prop on the wall to see why it was flagged.</span></li>
        <li><span>Click it again to exorcise it in this session. In the extension, Quick Fix edits the file.</span></li>
        <li><span>Choose <strong>Let it rot</strong> to see what neglect does to the room.</span></li>
      </ol>
    </section>
    <section class="stage-guide__section stage-guide__legend" aria-labelledby="stage-legend-heading">
      <h2 id="stage-legend-heading">What the ghosts mean</h2>
      <dl>${GHOST_TYPES.map(([code, meaning]) => `<div><dt><code>${code}</code></dt><dd>${meaning}</dd></div>`).join('')}</dl>
      <p class="stage-guide__props">Scrolls are steering rules, clocks are hooks, and boards are agent profiles.</p>
    </section>
    <p class="stage-guide__note">Verified findings age into dithered horror. Healthy agents stay untouched until the final stage.</p>
  </aside>`;
}
