// Tamanho dos arquivos (F0-T09, DoD-13). Uso: npm run check:tamanho [-- --atualizar | --criar]
//
// Componente (.jsx ou .tsx em src/, fora dos testes) até 300 linhas; qualquer outro arquivo de código ou
// de estilo até 400. Os arquivos antigos maiores que isso ficam na lista de exceções, com o tamanho atual.
import fs from 'node:fs';
import path from 'node:path';
import { arquivosDoRepositorio, conferirLinhaDeBase, RAIZ } from './linhaDeBase.mjs';

const CODIGO = /\.(js|jsx|mjs|cjs|ts|tsx|css)$/;
const limiteDe = (/** @type {string} */ arquivo) =>
  /^src\/.*\.(jsx|tsx)$/.test(arquivo) && !/\.test\.[jt]sx$/.test(arquivo) ? 300 : 400;
const linhasDe = (/** @type {string} */ texto) => texto.split('\n').length - (texto.endsWith('\n') || !texto ? 1 : 0);

/** @type {Record<string, number>} */
const atuais = {};
for (const arquivo of arquivosDoRepositorio().filter((a) => CODIGO.test(a))) {
  const linhas = linhasDe(fs.readFileSync(path.join(RAIZ, arquivo), 'utf8'));
  if (linhas > limiteDe(arquivo)) atuais[arquivo] = linhas;
}

process.exitCode = conferirLinhaDeBase({
  titulo: 'Tamanho dos arquivos (DoD-13)',
  arquivo: 'scripts/qualidade/excecoes-tamanho.json',
  comando: 'npm run check:tamanho',
  atuais,
  argumentos: process.argv.slice(2),
  detalhar: (arquivo) => [`limite: ${limiteDe(arquivo)} linhas`],
});
