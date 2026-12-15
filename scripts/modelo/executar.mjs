// Roda um script TypeScript de `scripts/` (F6-T04): `node scripts/modelo/executar.mjs <arquivo.ts> [argumentos…]`.
//
// As migrações e as auditorias usam os esquemas v2 e o domínio, que são TypeScript com os atalhos do tsconfig
// (`@plataforma`, `@modulos`). Sem dependência nova (sem `tsx`): o Vite, que já é do projeto, carrega o arquivo pelo
// `runnerImport`, com os atalhos do tsconfig, como o Vitest faz nos testes. O arquivo exporta
// `principal(argumentos): Promise<number>`, e o código devolvido vira o código de saída.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { runnerImport } from 'vite';
import { RAIZ } from '../emu/portas.mjs';

const [arquivo, ...argumentos] = process.argv.slice(2);
if (!arquivo || !arquivo.endsWith('.ts')) {
  console.error('Uso: node scripts/modelo/executar.mjs <arquivo.ts> [argumentos…]');
  process.exit(1);
}
const absoluto = path.resolve(RAIZ, arquivo);
if (path.relative(path.join(RAIZ, 'scripts'), absoluto).startsWith('..')) {
  console.error(`Só roda arquivos de scripts/: ${arquivo}`);
  process.exit(1);
}

try {
  const { module: modulo } = await runnerImport(pathToFileURL(absoluto).href, {
    configFile: false,
    root: RAIZ,
    logLevel: 'error',
    resolve: { tsconfigPaths: true },
  });
  if (typeof modulo.principal !== 'function') throw new Error(`${arquivo} não exporta principal(argumentos).`);
  process.exitCode = await modulo.principal(argumentos);
} catch (erro) {
  console.error(`Erro: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exitCode = 1;
}
