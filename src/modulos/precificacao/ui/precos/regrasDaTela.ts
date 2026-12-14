// As regras de preço como a aba de origens as lê (F5-T06.a; D-82): o formato de hoje, com os nomes e os mapas de
// preço; as contas dos indicadores e a ordem da lista são as do RegrasPrecoView de antes.
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';

export type Mapa = Readonly<Record<string, unknown>>;

const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
export const mapaDe = (v: unknown): Mapa => (v && typeof v === 'object' ? (v as Mapa) : {});

export const ativa = (regra: ObjetoDeTelaV1) => regra['ativo'] !== false;
export const nomeDaOrigemDaRegra = (regra: ObjetoDeTelaV1) => texto(regra['origemNome']) || texto(regra['eventoNome']);
export const origemDaRegra = (regra: ObjetoDeTelaV1) => texto(regra['origemId']) || texto(regra['eventoId']);

/** Ativas primeiro, depois pelo nome da origem (pt-BR, sem caixa). */
export const regrasEmOrdem = (regras: ListaDeTelaV1): ObjetoDeTelaV1[] =>
  [...regras].sort((a, b) => {
    const diferenca = Number(ativa(b)) - Number(ativa(a));
    if (diferenca !== 0) return diferenca;
    return nomeDaOrigemDaRegra(a).localeCompare(nomeDaOrigemDaRegra(b), 'pt-BR', { sensitivity: 'base' });
  });

export function resumoDasRegras(regras: ListaDeTelaV1, origens: ListaDeTelaV1) {
  const configuradas = new Set(regras.map(origemDaRegra));
  const somar = (campo: string) => regras.reduce((total, r) => total + Object.keys(mapaDe(r[campo])).length, 0);
  return {
    configuradas,
    semRegra: origens.filter((o) => !configuradas.has(o.id)),
    ativas: regras.filter(ativa).length,
    categorias: somar('precosPorCategoria'),
    produtos: somar('precosPorProduto'),
  };
}

/** O nome de cada item (categoria, coleção ou produto) pelo id. */
export const nomesPorId = (lista: ListaDeTelaV1): ReadonlyMap<string, string> =>
  new Map(lista.map((o) => [o.id, texto(o['nome'])]));
