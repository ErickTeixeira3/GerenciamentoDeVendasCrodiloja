// Aceite das migrações no emulador (F6-T04): `npm run test:migracoes`, que sobe um emulador próprio com Auth e
// Firestore (scripts/emu/executar.mjs). Lê a semente fora do repositório; sem ela, é pulado. Fora do `verify` e do CI.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['tests/migracoes/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 900_000,
    hookTimeout: 120_000,
  },
});
