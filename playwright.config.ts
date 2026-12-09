// Testes E2E (F0-T09; a caracterização vem na F0-T12): `npm run test:e2e`, que sobe um emulador próprio
// (scripts/emu/executar.mjs). O Playwright sobe o app (`vite --mode emulator`) com as mesmas variáveis
// CRODILOJA_EMU_*, então o app conecta ao mesmo emulador. Cada instância usa a porta 5180 + instância.
import { defineConfig, devices } from '@playwright/test';

const instancia = Number(process.env.CRODILOJA_EMU_INSTANCIA ?? 0);
const porta = 5180 + instancia;
const endereco = `http://127.0.0.1:${porta}`;
const saida = `node_modules/.e2e/dist-${instancia}`;

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [['list']],
  use: { baseURL: endereco, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Build de produção servido pelo `vite preview`: é o que o usuário roda (sem o StrictMode do modo dev).
    // A saída fica fora do `dist/`, para não se misturar com o build do deploy.
    command: `npx vite build --mode emulator --outDir ${saida} --emptyOutDir --logLevel warn && npx vite preview --mode emulator --outDir ${saida} --host 127.0.0.1 --port ${porta} --strictPort`,
    url: endereco,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
