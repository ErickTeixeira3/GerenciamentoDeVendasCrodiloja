// check:caminhos (F0-T09; completado na F3-T08; plano §4.3). Uso: npm run check:caminhos [-- --atualizar | --criar]
//
// 1. `collection(`, `doc(` e `collectionGroup(` só em src/plataforma/infra/. Linha de base: excecoes-caminhos.json.
// 2. `collectionGroup(` só com o nome dado por `caminhos.grupoDeColecoes(`, que só aceita `empresa/Membros`. Sem
//    exceção.
// 3. Nome de coleção declarado (e os segmentos `Empresas` e `Lojas`) só no construtor de caminhos
//    (`plataforma/tenancy/caminhos.ts`), nas declarações (`modulo.dados.ts`) e nos testes. Na camada de dados conta
//    também o nome sozinho; no resto, só um texto com cara de caminho. Linha de base: excecoes-colecoes.json.
// O código antigo fica nas linhas de base, que só diminuem e ficam vazias na F5-T08. `--criar` vale só para a linha
// de base que ainda não existe.
import fs from 'node:fs';
import path from 'node:path';
import {
  chamadasDoSdk,
  ehCamadaDeDados,
  gruposForaDeMembros,
  nomesDeclarados,
  nomesDeColecao,
  podeCitarColecoes,
} from './caminhosRegras.mjs';
import { arquivosDoRepositorio, conferirLinhaDeBase, RAIZ } from './linhaDeBase.mjs';

const ehTeste = (/** @type {string} */ arquivo) => /\.test\.[jt]sx?$/.test(arquivo);
const textos = new Map(
  arquivosDoRepositorio()
    .filter((arquivo) => /^src\/.*\.(js|jsx|mjs|ts|tsx)$/.test(arquivo))
    .map((arquivo) => [arquivo, fs.readFileSync(path.join(RAIZ, arquivo), 'utf8')]),
);
const nomes = nomesDeclarados([...textos].filter(([arquivo]) => !ehTeste(arquivo)).map(([, texto]) => texto));

/** @typedef {import('./caminhosRegras.mjs').Achado} Achado */
/** @param {(arquivo: string, texto: string) => Achado[]} regra */
function aplicar(regra) {
  /** @type {Record<string, number>} */
  const atuais = {};
  /** @type {Record<string, string[]>} */
  const onde = {};
  for (const [arquivo, texto] of textos) {
    const achados = regra(arquivo, texto);
    if (!achados.length) continue;
    atuais[arquivo] = achados.length;
    onde[arquivo] = achados.map((a) => `linha ${a.linha}: ${a.trecho}`);
  }
  return { atuais, detalhar: (/** @type {string} */ arquivo) => onde[arquivo] ?? [] };
}

const argumentos = process.argv.slice(2);
const argumentosPara = (/** @type {string} */ arquivo) =>
  fs.existsSync(path.join(RAIZ, arquivo)) ? argumentos.filter((a) => a !== '--criar') : argumentos;

const sdk = aplicar((arquivo, texto) => (arquivo.startsWith('src/plataforma/infra/') ? [] : chamadasDoSdk(texto)));
const codigoSdk = conferirLinhaDeBase({
  titulo: 'Caminhos do Firestore fora de src/plataforma/infra',
  arquivo: 'scripts/qualidade/excecoes-caminhos.json',
  comando: 'npm run check:caminhos',
  argumentos: argumentosPara('scripts/qualidade/excecoes-caminhos.json'),
  ...sdk,
});

const grupos = aplicar((arquivo, texto) => (ehTeste(arquivo) ? [] : gruposForaDeMembros(texto)));
const codigoGrupos = Object.keys(grupos.atuais).length ? 1 : 0;
if (codigoGrupos) {
  const linhas = Object.keys(grupos.atuais).flatMap((a) => [
    `  - ${a}`,
    ...grupos.detalhar(a).map((d) => `      ${d}`),
  ]);
  console.error(`collectionGroup fora de empresa/Membros (use caminhos.grupoDeColecoes):\n${linhas.join('\n')}`);
} else {
  console.log('collectionGroup: ok (só empresa/Membros).');
}

const colecoes = aplicar((arquivo, texto) =>
  podeCitarColecoes(arquivo) ? [] : nomesDeColecao(texto, nomes, ehCamadaDeDados(arquivo, texto)),
);
const codigoColecoes = conferirLinhaDeBase({
  titulo: `Nomes de coleção fora das declarações (${nomes.size} nomes)`,
  arquivo: 'scripts/qualidade/excecoes-colecoes.json',
  comando: 'npm run check:caminhos',
  argumentos: argumentosPara('scripts/qualidade/excecoes-colecoes.json'),
  ...colecoes,
});

process.exitCode = codigoSdk || codigoGrupos || codigoColecoes;
