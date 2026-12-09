// Testes das regras do Firestore (F0-T09): `npm run test:rules`, que sobe um emulador próprio
// (scripts/emu/executar.mjs) e passa a instância por CRODILOJA_EMU_INSTANCIA e CRODILOJA_EMU_PROJETO.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/rules/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
