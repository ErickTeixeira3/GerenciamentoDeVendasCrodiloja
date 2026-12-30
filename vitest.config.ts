// Testes de unidade (F0-T09): `npm run test`. Não carrega o vite.config.js, que exige as variáveis de um ambiente.
// Os atalhos @app, @plataforma e @modulos vêm do tsconfig.json, como no vite.config.js.
import fs from 'node:fs';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// O piso vale para o conjunto e para cada pasta do domínio (F15-T01; AF-35, DoD-15): um módulo bem coberto não esconde
// outro. A lista sai de `src/modulos`, para um módulo novo já nascer com o piso.
const PISO = { branches: 95, statements: 95, functions: 95, lines: 95 };
const DOMINIOS = [
  'src/plataforma/dominio',
  ...fs
    .readdirSync('src/modulos')
    .map((modulo) => `src/modulos/${modulo}/dominio`)
    .filter((pasta) => fs.existsSync(pasta)),
];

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
    // F6-T02.d1 (R-0126): 20 s por teste, como a integração. Com vários agentes na mesma máquina (D-77), os testes de
    // tela passavam de 5 s só pela carga e derrubavam o pre-commit; o que os testes conferem não muda.
    testTimeout: 20_000,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    // Cobertura (F2, DoD-15): `npm run test:cobertura`, que o `verify` roda, exige pelo menos 95% no domínio puro:
    // `plataforma/dominio`, as regras puras da plataforma e o `dominio/` de cada módulo, um por um (F15-T01).
    coverage: {
      provider: 'v8',
      include: [
        'src/plataforma/{dominio,acesso,assinatura,registros,alertas,eventos}/**/*.ts',
        'src/modulos/*/dominio/**/*.ts',
      ],
      exclude: ['**/*.test.ts', '**/index.ts'],
      reporter: ['text-summary'],
      thresholds: { ...PISO, ...Object.fromEntries(DOMINIOS.map((pasta) => [`${pasta}/**/*.ts`, PISO])) },
    },
  },
});
