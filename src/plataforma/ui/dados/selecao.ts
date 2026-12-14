// Seleção validada (F4-T01.b; M15, A5, D-24; plano §4.7, "Dados no aparelho"). Um id escolhido numa lista (a origem
// atual, o depósito da tela de estoque…), guardado no aparelho na chave da sessão (conta, empresa e loja) e conferido
// contra a lista a cada mudança dela, mas só depois que ela carregou: enquanto carrega, vale o que estava guardado.
// Se o id não estiver mais na lista (excluído ou de outra loja), a seleção cai no substituto e o guarda, para uma
// mudança posterior na lista (renomear, criar outro item) não trocar a escolha (A5). Com a lista vazia, nada fica em
// uso, mas o aparelho guarda a escolha, que volta quando a lista chega com itens: na 1ª abertura sem rede, o cache vazio
// chega como lista carregada e vazia, e a escolha se perderia (conferência da R4, R-0117).
import type { ArmazenamentoDaSessao } from '../../aplicacao/armazenamentoLocal';
import { criarStoreDeColecao, type EstadoDaColecao, type ListaDeTelaV1, type StoreDeColecao } from './storeDeColecao';

export interface StoreDeSelecao extends StoreDeColecao<string> {
  /** Escolhe e guarda no aparelho (vazio apaga). */
  escolher(id: string): void;
}

export interface DefinicaoDaSelecao {
  readonly area: string;
  readonly nome: string;
  /** O valor sem nada guardado, enquanto a lista carrega (padrão: vazio). */
  readonly inicial?: string;
  /** Vale sem estar na lista (por exemplo, "todos"). */
  readonly semprevalido?: (id: string) => boolean;
  /** O substituto de um id que não está na lista. */
  readonly substituto: (lista: ListaDeTelaV1) => string;
}

const ehTexto = (valor: unknown): valor is string => typeof valor === 'string';

/** O valor que a seleção deve ter com a lista atual; `null` = o atual vale (ou a lista ainda não carregou). */
export function selecaoConferida(
  atual: string,
  lista: EstadoDaColecao<ListaDeTelaV1>,
  definicao: Pick<DefinicaoDaSelecao, 'semprevalido' | 'substituto'>,
): string | null {
  if (!lista.carregada) return null;
  if (atual && (definicao.semprevalido?.(atual) || lista.valor.some((item) => item.id === atual))) return null;
  const substituto = definicao.substituto(lista.valor);
  return substituto === atual ? null : substituto;
}

export function criarSelecaoValidada(
  armazenamento: ArmazenamentoDaSessao,
  lista: StoreDeColecao<ListaDeTelaV1>,
  definicao: DefinicaoDaSelecao,
): StoreDeSelecao {
  const store = criarStoreDeColecao<string>('');
  const guardado = () => armazenamento.lerJson(definicao.area, definicao.nome, ehTexto) ?? '';
  store.receber(guardado() || (definicao.inicial ?? ''));
  const escolher = (id: string) => {
    store.receber(id);
    if (id) armazenamento.gravarJson(definicao.area, definicao.nome, id);
    else armazenamento.remover(definicao.area, definicao.nome);
  };
  const conferir = (estado: EstadoDaColecao<ListaDeTelaV1>) => {
    const emUso = store.getState().valor;
    const vazia = estado.carregada && estado.valor.length === 0;
    // Depois de uma lista vazia, a escolha guardada volta a valer quando a lista chega com itens.
    const atual = emUso || (estado.valor.length > 0 ? guardado() : '');
    const novo = selecaoConferida(atual, estado, definicao);
    if (vazia) {
      if (novo !== null) store.receber(novo); // só em uso: o aparelho mantém a escolha
    } else if (novo !== null) escolher(novo);
    else if (atual !== emUso) store.receber(atual);
  };
  lista.subscribe(conferir);
  conferir(lista.getState());
  return Object.assign(store, { escolher });
}
