// Golden master local (F2-T09): `npm run test:golden`. Lê a semente fora do repositório e grava o relatório em
// ~/crodiloja-dados/golden/; sem a semente, os testes são pulados. Fica fora do `verify` (DoD: dados locais).
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['tests/golden/**/*.test.ts'],
    environment: 'node',
  },
});
