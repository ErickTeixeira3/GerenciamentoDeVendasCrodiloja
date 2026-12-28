// Testes de integração no emulador (F3-T06): `npm run test:integracao`, que sobe um emulador próprio
// (scripts/emu/executar.mjs) e passa a instância por CRODILOJA_EMU_INSTANCIA e CRODILOJA_EMU_PROJETO.
// Os atalhos @app, @plataforma e @modulos vêm do tsconfig.json, como nos testes de unidade.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['tests/integracao/**/*.test.ts'],
    // F14-T01: nenhum fluxo pode deixar um documento fora do formato.
    setupFiles: ['tests/integracao/formato.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
