// check:caminhos, versão de base (F0-T09; plano §4.3). Uso: npm run check:caminhos [-- --atualizar | --criar]
//
// `collection(`, `doc(` e `collectionGroup(` só podem aparecer em src/plataforma/infra/. O código antigo
// fica na lista de exceções, com a contagem atual. A F3-T08 completa a verificação: caminho montado fora
// de `plataforma/tenancy/caminhos.ts`, nome de coleção fora da declaração do módulo e `collectionGroup`
// fora de `Membros`.
import fs from 'node:fs';
import path from 'node:path';
import { arquivosDoRepositorio, conferirLinhaDeBase, RAIZ } from './linhaDeBase.mjs';

const CHAMADA = /\b(collection|doc|collectionGroup)\s*\(/g;
const verificados = arquivosDoRepositorio().filter(
  (arquivo) => /^src\/.*\.(js|jsx|mjs|ts|tsx)$/.test(arquivo) && !arquivo.startsWith('src/plataforma/infra/'),
);

/** @type {Record<string, number>} */
const atuais = {};
/** @type {Record<string, string[]>} */
const onde = {};
for (const arquivo of verificados) {
  const linhas = fs.readFileSync(path.join(RAIZ, arquivo), 'utf8').split('\n');
  linhas.forEach((texto, i) => {
    for (const achado of texto.matchAll(CHAMADA)) {
      atuais[arquivo] = (atuais[arquivo] ?? 0) + 1;
      (onde[arquivo] ??= []).push(`linha ${i + 1}: ${achado[0]}`);
    }
  });
}

process.exitCode = conferirLinhaDeBase({
  titulo: 'Caminhos do Firestore fora de src/plataforma/infra',
  arquivo: 'scripts/qualidade/excecoes-caminhos.json',
  comando: 'npm run check:caminhos',
  atuais,
  argumentos: process.argv.slice(2),
  detalhar: (arquivo) => onde[arquivo] ?? [],
});
