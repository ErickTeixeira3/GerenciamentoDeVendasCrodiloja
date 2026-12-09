// Regras do check:registro (F0-T10, DoD-21; AGENTS.md §3 e §9). Funções puras.
//
// - O REGISTRO tem as entradas `## R-nnnn` em sequência, sem buraco nem repetição, e cada uma tem
//   exatamente uma linha no índice, na mesma ordem.
// - Todo commit da refatoração cita na mensagem `(R-nnnn)` ou uma faixa `(R-nnnn–R-mmmm)`, e cada número
//   citado existe no REGISTRO.
// - Nas branches `agente/*`, um commit pode citar `(R-????)`: o coordenador numera na integração (§9).

const ENTRADA = /^## R-(\d{4})\s*$/gm;
const LINHA_DO_INDICE = /^\| \[R-(\d{4})\]\(#r-(\d{4})\) \|/gm;
const CITACAO = /\((R-(?:\d{4}|\?{4})(?:\s*[–-]\s*R-\d{4})?(?:,\s*R-\d{4})*)\)\s*$/;

/** Números das entradas e das linhas do índice, na ordem em que aparecem. */
export function lerRegistro(/** @type {string} */ texto) {
  const entradas = [...texto.matchAll(ENTRADA)].map((m) => Number(m[1]));
  const indice = [];
  const ancorasErradas = [];
  for (const m of texto.matchAll(LINHA_DO_INDICE)) {
    indice.push(Number(m[1]));
    if (m[1] !== m[2]) ancorasErradas.push(`R-${m[1]}`);
  }
  return { entradas, indice, ancorasErradas };
}

const r = (/** @type {number} */ n) => `R-${String(n).padStart(4, '0')}`;

/** Problemas da estrutura do REGISTRO. */
export function problemasDoRegistro(/** @type {string} */ texto) {
  const { entradas, indice, ancorasErradas } = lerRegistro(texto);
  const problemas = [];
  entradas.forEach((n, i) => {
    if (n !== i + 1) problemas.push(`Entrada fora de sequência: ${r(n)} na posição de ${r(i + 1)}.`);
  });
  if (entradas.join() !== indice.join()) {
    const semIndice = entradas.filter((n) => !indice.includes(n)).map(r);
    const semEntrada = indice.filter((n) => !entradas.includes(n)).map(r);
    if (semIndice.length) problemas.push(`Entradas sem linha no índice: ${semIndice.join(', ')}.`);
    if (semEntrada.length) problemas.push(`Linhas do índice sem entrada: ${semEntrada.join(', ')}.`);
    if (!semIndice.length && !semEntrada.length) problemas.push('O índice não está na mesma ordem das entradas.');
  }
  if (ancorasErradas.length) problemas.push(`Linhas do índice com âncora errada: ${ancorasErradas.join(', ')}.`);
  return { problemas, entradas: new Set(entradas) };
}

/**
 * Números citados no fim da mensagem de um commit, ou `null` se não houver citação.
 * `(R-0001–R-0005)` vira 1 a 5; `(R-????)` vira `['????']`.
 * @returns {(number | '????')[] | null}
 */
export function numerosCitados(/** @type {string} */ assunto) {
  const m = assunto.match(CITACAO);
  if (!m?.[1]) return null;
  if (m[1] === 'R-????') return ['????'];
  /** @type {number[]} */
  const numeros = [];
  for (const parte of m[1].split(',')) {
    const [de, ate] = parte.split(/[–-]\s*R-/).map((x) => Number(x.replace(/\D/g, '')));
    if (de === undefined) continue;
    for (let n = de; n <= (ate ?? de); n += 1) numeros.push(n);
  }
  return numeros;
}

/**
 * Problemas dos commits.
 * @param {{ hash: string, assunto: string }[]} commits
 * @param {Set<number>} entradas
 * @param {string} branch
 */
export function problemasDosCommits(commits, entradas, branch) {
  const deAgente = branch.startsWith('agente/');
  const problemas = [];
  for (const { hash, assunto } of commits) {
    const numeros = numerosCitados(assunto);
    const curto = hash.slice(0, 7);
    if (!numeros) problemas.push(`${curto} não cita a entrada do REGISTRO: "${assunto}".`);
    else if (numeros[0] === '????') {
      if (!deAgente) problemas.push(`${curto} usa (R-????), que só vale numa branch agente/* (está em ${branch}).`);
    } else {
      const faltam = numeros.filter((n) => typeof n === 'number' && !entradas.has(n));
      if (faltam.length)
        problemas.push(`${curto} cita ${faltam.map((n) => r(Number(n))).join(', ')}, que não existe no REGISTRO.`);
    }
  }
  return problemas;
}
