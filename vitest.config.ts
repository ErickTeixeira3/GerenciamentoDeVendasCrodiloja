// Testes de unidade (F0-T09): `npm run test`. Não carrega o vite.config.js, que exige as variáveis de um ambiente.
// Os atalhos @app, @plataforma e @modulos vêm do tsconfig.json, como no vite.config.js.
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    include: [
      'src/**/*.test.{ts,tsx}',
      'scripts/**/*.test.ts',
      'tests/unidade/**/*.test.{ts,tsx}',
      'tests/extensao/**/*.test.{ts,tsx}',
    ],
    environment: 'node',
    setupFiles: ['tests/suporte/vitest.setup.ts'],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    // Cobertura (F2, DoD-15): `npm run test:cobertura`, que o `verify` roda, exige pelo menos 95% no domínio puro:
    // `plataforma/dominio`, as regras puras da plataforma e o `dominio/` de cada módulo.
    coverage: {
      provider: 'v8',
      include: [
        'src/plataforma/{dominio,acesso,assinatura,registros,alertas,eventos}/**/*.ts',
        'src/modulos/*/dominio/**/*.ts',
      ],
      exclude: ['**/*.test.ts', '**/index.ts'],
      reporter: ['text-summary'],
      thresholds: { branches: 95, statements: 95, functions: 95, lines: 95 },
    },
  },
});
