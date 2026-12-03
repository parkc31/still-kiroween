import { readFileSync } from 'node:fs';
import { contrastRatio, panelTokenContrastPairs } from '../../src/panel/contrast';

const panelStyles = readFileSync(new URL('../../src/panel/styles.css', import.meta.url), 'utf8');

describe('panel design tokens', () => {
  it('keeps text token pairs at WCAG AA contrast', () => {
    panelTokenContrastPairs.forEach(({ name, foreground, background }) => {
      expect(contrastRatio(foreground, background), name).toBeGreaterThanOrEqual(4.5);
      expect(panelStyles).toContain(foreground);
      expect(panelStyles).toContain(background);
    });
  });

  it('keeps literal colours inside the root token block', () => {
    const rootEnd = panelStyles.indexOf('}\n\n* {');
    const tokenBlock = panelStyles.slice(0, rootEnd);
    const remainingStyles = panelStyles.slice(rootEnd);

    expect(tokenBlock).toContain('--sk-bg: #17151b');
    expect(tokenBlock).toContain('--sk-red: #b43a32');
    expect(remainingStyles).not.toMatch(/#[\da-f]{3,8}\b/iu);
    expect(remainingStyles).not.toMatch(/\brgba?\(/iu);
  });
});
