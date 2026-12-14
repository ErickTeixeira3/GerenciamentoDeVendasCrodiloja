// As promoções como a aba as lê (F5-T06.c; D-82): o formato de hoje. As contas dos indicadores e os nomes dos alvos
// são os do RegrasPrecoView de antes.
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';

const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
const lista = (v: unknown): readonly unknown[] => (Array.isArray(v) ? v : []);

export const nomeDaPromocao = (promocao: ObjetoDeTelaV1) => texto(promocao['nome']);
export const promocaoAtiva = (promocao: ObjetoDeTelaV1) => promocao['ativo'] !== false;

/** Vale em todas as origens: sem lista, lista vazia ou com "todas". */
export function emTodasAsOrigens(promocao: ObjetoDeTelaV1): boolean {
  const ids = lista(promocao['origemIds']);
  return ids.length === 0 || ids.includes('todas');
}

export const quantasOrigens = (promocao: ObjetoDeTelaV1) => lista(promocao['origemIds']).length;

export function resumoDasPromocoes(promocoes: ListaDeTelaV1) {
  const doAlvo = (tipo: string) => promocoes.filter((p) => p['tipoAlvo'] === tipo).length;
  return {
    ativas: promocoes.filter(promocaoAtiva).length,
    categoria: doAlvo('categoria'),
    colecao: doAlvo('colecao'),
    produto: doAlvo('produto'),
  };
}

export interface ListasDosAlvos {
  readonly categorias: ListaDeTelaV1;
  readonly colecoes: ListaDeTelaV1;
  readonly produtos: ListaDeTelaV1;
}

const LISTA_DO_ALVO: Readonly<Record<string, keyof ListasDosAlvos>> = {
  categoria: 'categorias',
  colecao: 'colecoes',
  produto: 'produtos',
};

/** A lista de onde vêm os alvos de um tipo (vazia para "Todo o Carrinho"). */
export const opcoesDoAlvo = (tipoAlvo: string, listas: ListasDosAlvos): ListaDeTelaV1 => {
  const chave = LISTA_DO_ALVO[tipoAlvo];
  return chave ? listas[chave] : [];
};

/** Os nomes dos alvos da promoção que ainda existem. */
export function nomesDosAlvos(promocao: ObjetoDeTelaV1, listas: ListasDosAlvos): string[] {
  const nomes = new Map(opcoesDoAlvo(texto(promocao['tipoAlvo']), listas).map((o) => [o.id, texto(o['nome'])]));
  return lista(promocao['alvoIds'])
    .map((id) => (typeof id === 'string' ? nomes.get(id) : undefined))
    .filter((nome): nome is string => Boolean(nome));
}
