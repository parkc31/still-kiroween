import { readFileSync } from 'node:fs';
import { contrastRatio, darkChromeContrastPairs } from '../../src/panel/contrast';

const panelStyles = readFileSync(new URL('../../src/panel/styles.css', import.meta.url), 'utf8');

describe('dark panel chrome contrast', () => {
  it('keeps titles, model copy, and inactive text at WCAG AA contrast', () => {
    darkChromeContrastPairs.forEach(({ name, foreground, background }) => {
      expect(contrastRatio(foreground, background), name).toBeGreaterThanOrEqual(4.5);
      expect(panelStyles).toContain(foreground);
      expect(panelStyles).toContain(background);
    });
  });
});
