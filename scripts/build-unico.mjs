// Build de TESTE com o aceite unico ligado, em dist-unico/ (o dist/ publicado nao muda). So o
// tests/aceite-unico.spec.js usa esta saida.
import { spawnSync } from 'node:child_process';

const r = spawnSync(process.execPath, ['scripts/build.mjs'], {
  env: { ...process.env, CONSENT_SHARED: '1', LP_DIST: 'dist-unico' },
  stdio: 'inherit'
});
process.exit(r.status ?? 1);
