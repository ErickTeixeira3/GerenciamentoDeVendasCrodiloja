// Testes das regras do Firestore (F0-T09): `npm run test:rules`, que sobe um emulador próprio
// (scripts/emu/executar.mjs) e passa a instância por CRODILOJA_EMU_INSTANCIA e CRODILOJA_EMU_PROJETO.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Os atalhos @app, @plataforma e @modulos vêm do tsconfig.json (os testes v2 leem os esquemas e as ações).
  resolve: { tsconfigPaths: true },
  test: {
    include: ['tests/rules/**/*.test.ts'],
    // Junta a cobertura das regras v2 de todos os arquivos e mostra o relatório no fim (F6-T06.b).
    globalSetup: ['tests/rules/v2/cobertura.global.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 20_000,
    // As regras v2 levam uns 20 s para compilar no emulador (F6-T06.b).
    hookTimeout: 120_000,
  },
});
