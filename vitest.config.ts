// Testes de unidade (F0-T09): `npm run test`. Não carrega o vite.config.js, que exige as variáveis de um ambiente.
// Os atalhos @app, @plataforma e @modulos vêm do tsconfig.json, como no vite.config.js.
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts', 'tests/unidade/**/*.test.{ts,tsx}'],
    environment: 'node',
    setupFiles: ['tests/suporte/vitest.setup.ts'],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
  },
});
