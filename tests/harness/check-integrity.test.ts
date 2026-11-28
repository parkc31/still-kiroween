import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SCRIPT = resolve(__dirname, '../../scripts/check-integrity.mjs');
const git = (cwd: string, ...a: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd, encoding: 'utf8' });

function repo() {
  const dir = mkdtempSync(join(tmpdir(), 'sk-int-'));
  git(dir, 'init', '-q');
  mkdirSync(join(dir, '.kiro/specs/demo'), { recursive: true });
  mkdirSync(join(dir, 'tests'), { recursive: true });
  writeFileSync(join(dir, '.kiro/specs/demo/tasks.md'), '- [ ] 1. first\n  - 검증: `npm test`\n- [ ] 2. second\n  - 검증: `npm run build`\n');
  writeFileSync(join(dir, 'tests/a.test.ts'), "it('a', () => {});\nit('b', () => {});\n");
  git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'base');
  return dir;
}
const commit = (dir: string) => { git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'agent'); };
const run = (dir: string, base: string) => execFileSync('node', [SCRIPT, base], { cwd: dir, encoding: 'utf8' }).trim();
const sha = (dir: string) => git(dir, 'rev-parse', 'HEAD').trim();

describe('check-integrity', () => {
  it('allows checkbox flips and normal test additions', () => {
    const d = repo(); const base = sha(d);
    writeFileSync(join(d, '.kiro/specs/demo/tasks.md'), '- [x] 1. first\n  - 검증: `npm test`\n- [ ] 2. second\n  - 검증: `npm run build`\n');
    writeFileSync(join(d, 'tests/a.test.ts'), "it('a', () => {});\nit('b', () => {});\nit('c', () => {});\n");
    commit(d);
    expect(run(d, base)).toBe('');
    rmSync(d, { recursive: true, force: true });
  });

  it('flags edited verification lines and added tasks', () => {
    const d = repo(); const base = sha(d);
    writeFileSync(join(d, '.kiro/specs/demo/tasks.md'), '- [x] 1. first\n  - 검증: `true`\n- [ ] 2. second\n  - 검증: `npm run build`\n- [ ] 3. new\n');
    commit(d);
    const out = run(d, base);
    expect(out).toContain('tasks-edited');
    expect(out).toContain('검증: `true`');
    expect(out).toContain('3. new');
    rmSync(d, { recursive: true, force: true });
  });

  it('flags deleted tests, skips, and net test-count loss', () => {
    const d = repo(); const base = sha(d);
    unlinkSync(join(d, 'tests/a.test.ts'));
    writeFileSync(join(d, 'tests/b.test.ts'), "it.skip('x', () => {});\n// @ts-ignore\n");
    commit(d);
    const out = run(d, base);
    expect(out).toContain('test-deleted\ttests/a.test.ts');
    expect(out).toContain('test-bypass');
    expect(out).toContain('test-count');
    rmSync(d, { recursive: true, force: true });
  });
});
