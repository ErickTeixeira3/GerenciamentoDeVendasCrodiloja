// Regras do check:caminhos (F0-T09, completadas na F3-T08; plano §4.3 e §4.8). Funções puras, testadas em
// caminhos.test.ts; o script caminhos.mjs as aplica aos arquivos do repositório.

/** Segmentos fixos dos caminhos v2 (plano §5.1), que também só `caminhos.ts` escreve. */
export const NOMES_DE_ESTRUTURA = ['Empresas', 'Lojas'];

/**
 * Onde nomes de coleção podem aparecer: o construtor de caminhos, as declarações dos módulos (`modulo.dados.ts` e
 * `colecoes.ts`, que também dá as chaves aos repositórios) e os testes.
 */
export function podeCitarColecoes(/** @type {string} */ arquivo) {
  return (
    arquivo === 'src/plataforma/tenancy/caminhos.ts' ||
    /(^|\/)modulo\.dados\.ts$/.test(arquivo) ||
    /^src\/modulos\/[^/]+\/colecoes\.ts$/.test(arquivo) ||
    /\.test\.[jt]sx?$/.test(arquivo)
  );
}

/** Camada de dados: infra (da plataforma ou de um módulo), o código antigo de serviços e quem importa o Firestore. */
export function ehCamadaDeDados(/** @type {string} */ arquivo, /** @type {string} */ texto) {
  return (
    /(^|\/)infra\//.test(arquivo) || arquivo.startsWith('src/services/') || /['"]firebase\/firestore['"]/.test(texto)
  );
}

/** Tira os comentários `//` (no começo da linha ou depois de espaço) e os blocos `/* … *\/`, mantendo as linhas. */
export function semComentarios(/** @type {string} */ texto) {
  return texto
    .replace(/\/\*[\s\S]*?\*\//g, (bloco) => bloco.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((linha) => linha.replace(/(^|\s)\/\/.*$/, '$1'))
    .join('\n');
}

/**
 * Nomes declarados com `declararColecao('escopo', 'Nome', …)` e os `nomeNaRaiz: 'X'` (formato fixo das
 * declarações; o teste confere que bate com o registro de verdade).
 * @param {string[]} textos
 */
export function nomesDeclarados(textos) {
  const nomes = new Set(NOMES_DE_ESTRUTURA);
  for (const texto of textos) {
    for (const [, nome] of texto.matchAll(/declararColecao\(\s*'(?:global|empresa|loja)',\s*'(\w+)'/g)) nomes.add(nome);
    for (const [, nome] of texto.matchAll(/nomeNaRaiz:\s*'(\w+)'/g)) nomes.add(nome);
  }
  return nomes;
}

/** @typedef {{ linha: number, trecho: string }} Achado */

/** @param {string} texto @param {RegExp} padrao @returns {Achado[]} */
function acharPorLinha(texto, padrao) {
  /** @type {Achado[]} */
  const achados = [];
  semComentarios(texto)
    .split('\n')
    .forEach((linha, i) => {
      for (const achado of linha.matchAll(padrao)) achados.push({ linha: i + 1, trecho: achado[0] });
    });
  return achados;
}

/** Regra 1: chamadas que montam referências do Firestore (só em src/plataforma/infra). */
export function chamadasDoSdk(/** @type {string} */ texto) {
  return acharPorLinha(texto, /\b(collection|doc|collectionGroup)\s*\(/g);
}

/** Regra 2: `collectionGroup(` sem o nome vindo de `grupoDeColecoes(` na mesma linha (só `empresa/Membros`). */
export function gruposForaDeMembros(/** @type {string} */ texto) {
  return acharPorLinha(texto, /\bcollectionGroup\s*\(.*$/g).filter((a) => !a.trecho.includes('grupoDeColecoes('));
}

/**
 * Regra 3: textos que citam uma coleção declarada. Em qualquer arquivo, um texto com cara de caminho (`Nome/…`,
 * `…/Nome`); na camada de dados, também o nome sozinho (`'Vendas'`).
 * @param {string} texto @param {Set<string>} nomes @param {boolean} camadaDeDados @returns {Achado[]}
 */
export function nomesDeColecao(texto, nomes, camadaDeDados) {
  return acharPorLinha(texto, /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g).filter(({ trecho }) => {
    const valor = trecho.slice(1, -1);
    if (camadaDeDados && nomes.has(valor)) return true;
    // Especificadores de módulo (`./components/Vendas/…`, `@modulos/…`) não são caminhos do Firestore.
    if (!valor.includes('/') || /^[.@]/.test(valor)) return false;
    return valor.split('/').some((segmento) => nomes.has(segmento.trim()));
  });
}
