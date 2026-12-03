// 확장 호스트 번들 (spec D가 필요하면 고친다). vscode는 외부 모듈.
import { build } from 'esbuild';
await build({
  entryPoints: ['src/extension/extension.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  external: ['vscode'],
  outfile: 'dist-ext/extension.cjs',
  sourcemap: true,
  logLevel: 'warning',
});
