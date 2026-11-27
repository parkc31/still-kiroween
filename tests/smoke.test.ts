import picomatch from 'picomatch';
import { parse } from 'yaml';
import { SCENE_HEIGHT, SCENE_WIDTH } from '../src/contracts';

describe('scaffold', () => {
  it('has the agreed logical scene size', () => {
    expect(SCENE_WIDTH).toBe(480);
    expect(SCENE_HEIGHT).toBe(300);
  });
  it('resolves runtime dependencies', () => {
    expect(picomatch('src/**', { dot: true })('src/a/b.ts')).toBe(true);
    expect(parse('inclusion: fileMatch').inclusion).toBe('fileMatch');
  });
});
