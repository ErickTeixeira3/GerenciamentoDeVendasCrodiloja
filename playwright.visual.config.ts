// Capturas de tela (F5-T01.a, D-81): `npm run test:visual`, com um emulador próprio, como o E2E. Cada tela é comparada
// com a captura "antes", guardada fora do repositório (`CRODILOJA_DADOS` ou `~/crodiloja-dados`, em `capturas/antes`),
// porque a imagem depende da renderização desta máquina; por isso fica fora do `verify` e do CI.
// Para gravar as capturas de uma tela de novo (diferença aceita e registrada): `npm run test:visual -- -g <trecho-do-nome> -u`
// (sem espaços: o `executar.mjs` recusa argumentos com espaço).
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

import { pastaDosDados } from './scripts/seed/lib/arquivos.mjs';

const instancia = Number(process.env.CRODILOJA_EMU_INSTANCIA ?? 0);
const porta = 5180 + instancia;
const endereco = `http://127.0.0.1:${porta}`;
const saida = `node_modules/.e2e/dist-${instancia}`;
const capturas = path.join(pastaDosDados(), 'capturas', process.env.CRODILOJA_CAPTURAS ?? 'antes');

export default defineConfig<{ tema: 'light' | 'dark' }>({
  testDir: 'tests/visual',
  outputDir: 'test-results/visual',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [['list']],
  timeout: 120_000,
  snapshotPathTemplate: `${capturas.replaceAll('\\', '/')}/{projectName}/{arg}{ext}`,
  expect: {
    timeout: 15_000,
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css', maxDiffPixels: 100 },
  },
  use: { baseURL: endereco, trace: 'retain-on-failure', ...devices['Desktop Chrome'], deviceScaleFactor: 1 },
  projects: [
    { name: 'claro', use: { tema: 'light' } },
    { name: 'escuro', use: { tema: 'dark' } },
  ],
  webServer: {
    command: `npx vite build --mode emulator --outDir ${saida} --emptyOutDir --logLevel warn && npx vite preview --mode emulator --outDir ${saida} --host 127.0.0.1 --port ${porta} --strictPort`,
    url: endereco,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
