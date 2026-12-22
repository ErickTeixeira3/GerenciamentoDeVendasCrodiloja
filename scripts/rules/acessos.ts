// Conta estática dos acessos das regras (F6-T06.b; RSK-15, R-0121): para cada `allow`, as chamadas `get`, `getAfter`,
// `exists` e `existsAfter` alcançáveis pela expressão, seguindo as funções chamadas. Cada chamada do texto conta uma
// vez (como o Firestore faz com a mesma chamada repetida na mesma regra), mas os dois lados de um `||` ou de um `?:`
// contam juntos: é o pior caso, sem cache, que o plano usa (o Firestore só garante que "algumas" vêm do cache).

export interface AcessosDaRegra {
  /** O caminho do `match`. */
  readonly caminho: string;
  /** As operações do `allow` (`create, update`). */
  readonly operacoes: string;
  readonly acessos: number;
}

interface Funcao {
  readonly corpo: string;
}

const ACESSO = /(?<![.\w])(get|getAfter|exists|existsAfter)\(/g;
const CHAMADA = /(?<![.\w])(\w+)\(/g;

/** O trecho entre a chave que abre em `inicio` e a que a fecha. */
function bloco(texto: string, inicio: number): { corpo: string; fim: number } {
  let profundidade = 0;
  for (let i = inicio; i < texto.length; i += 1) {
    if (texto[i] === '{') profundidade += 1;
    else if (texto[i] === '}') {
      profundidade -= 1;
      if (profundidade === 0) return { corpo: texto.slice(inicio + 1, i), fim: i };
    }
  }
  throw new Error('regras: chave sem fechamento');
}

const semComentarios = (texto: string) => texto.replace(/\/\/[^\n]*/g, '');

/** As funções declaradas: nome → corpo. */
export function funcoesDasRegras(texto: string): Map<string, Funcao> {
  const limpo = semComentarios(texto);
  const funcoes = new Map<string, Funcao>();
  for (const m of limpo.matchAll(/function (\w+)\([^)]*\)\s*\{/g)) {
    const abre = (m.index ?? 0) + m[0].length - 1;
    funcoes.set(m[1] as string, { corpo: bloco(limpo, abre).corpo });
  }
  return funcoes;
}

/** Os acessos alcançáveis por uma expressão: o conjunto de chamadas (função de origem e posição). */
export function acessosDaExpressao(expressao: string, funcoes: ReadonlyMap<string, Funcao>): Set<string> {
  const sitios = new Set<string>();
  const visitadas = new Set<string>();
  const visitar = (onde: string, texto: string) => {
    for (const m of texto.matchAll(ACESSO)) sitios.add(`${onde}@${m.index}`);
    for (const m of texto.matchAll(CHAMADA)) {
      const nome = m[1] as string;
      const funcao = funcoes.get(nome);
      if (!funcao || visitadas.has(nome)) continue;
      visitadas.add(nome);
      visitar(nome, funcao.corpo);
    }
  };
  visitar('(regra)', expressao);
  return sitios;
}

/** Os acessos de cada `allow` de cada `match`, na conta estática. */
export function contarAcessos(texto: string): AcessosDaRegra[] {
  const limpo = semComentarios(texto);
  const funcoes = funcoesDasRegras(limpo);
  const regras: AcessosDaRegra[] = [];
  for (const m of limpo.matchAll(/match (\/\S+)\s*\{/g)) {
    const caminho = m[1] as string;
    if (caminho.startsWith('/databases/')) continue;
    const { corpo } = bloco(limpo, (m.index ?? 0) + m[0].length - 1);
    for (const allow of corpo.matchAll(/allow ([\w, ]+):\s*if ([^;]+);/g)) {
      const expressao = allow[2] as string;
      regras.push({
        caminho,
        operacoes: (allow[1] as string).trim(),
        acessos: acessosDaExpressao(expressao, funcoes).size,
      });
    }
  }
  return regras;
}

/** Um lote real do app: as regras (caminho do `match` e operação) de cada documento que ele grava. */
export interface LoteDeReferencia {
  readonly nome: string;
  readonly documentos: readonly (readonly [caminho: string, operacao: string])[];
}

/** A conta estática de uma regra (caminho e operação); `null` se a regra não existe. */
export function acessosDaRegra(acessos: readonly AcessosDaRegra[], caminho: string, operacao: string): number | null {
  const regra = acessos.find((r) => r.caminho === caminho && r.operacoes.split(', ').includes(operacao));
  return regra ? regra.acessos : null;
}

/** O pior caso de cada lote de referência (RSK-24): a soma da conta estática das regras dos documentos dele. */
export function pioresCasosDosLotes(
  lotes: readonly LoteDeReferencia[],
  acessos: readonly AcessosDaRegra[],
  limite: number,
): { readonly linhas: string[]; readonly problemas: string[] } {
  const problemas: string[] = [];
  const linhas = lotes.map((lote) => {
    const partes = lote.documentos.map(([caminho, operacao]) => {
      const n = acessosDaRegra(acessos, caminho, operacao);
      if (n === null) problemas.push(`lote ${lote.nome}: regra inexistente (${caminho} ${operacao})`);
      return n ?? 0;
    });
    const soma = partes.reduce((a, b) => a + b, 0);
    if (soma > limite) problemas.push(`lote ${lote.nome}: ${soma} acessos, acima de ${limite}`);
    return `//   ${lote.nome}: ${soma} de ${limite} (${partes.join(' + ')})`;
  });
  return { linhas, problemas };
}
