// Entidades de teste para as telas (F13-T02; D-97, B): os mesmos cenários de antes, agora como as entidades que a
// sessão guarda, com o dinheiro em centavos. Só os campos que o teste dá mudam; o resto tem o valor de um documento
// v2 simples e ativo.
import type { ClassificacaoDoCatalogo, Produto } from '@modulos/catalogo/publico/dominio';
import type { Deposito } from '@modulos/estoque/publico/dominio';
import { centavos } from '@plataforma/dominio/dinheiro';
import { criarStoreDeColecao, type StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';

type ProdutoDeTeste = Partial<Omit<Produto, 'precoCentavos' | 'custoCentavos'>> & {
  readonly id: string;
  readonly precoCentavos?: number;
  readonly custoCentavos?: number | null;
};

export const produtoDeTeste = ({ precoCentavos = 0, custoCentavos = null, ...p }: ProdutoDeTeste): Produto => ({
  nome: p.id,
  categoriaId: null,
  colecaoId: null,
  ativo: true,
  excluido: false,
  fotoUrl: null,
  temFoto: false,
  versao: 1,
  varianteIds: [p.id],
  ...p,
  precoCentavos: centavos(precoCentavos),
  custoCentavos: custoCentavos === null ? null : centavos(custoCentavos),
});

export const classificacaoDeTeste = (id: string, nome: string, excluido = false): ClassificacaoDoCatalogo => ({
  id,
  nome,
  excluido,
});

/** Um depósito da loja (F13-T03). */
export const depositoDeTeste = (id: string, nome: string, padrao = false, excluido = false): Deposito => ({
  id,
  nome,
  descricao: '',
  padrao,
  excluido,
});

/** Uma store já carregada com o valor. */
export function storeCarregada<T>(valor: T): StoreDeColecao<T> {
  const s = criarStoreDeColecao<T>(valor);
  s.receber(valor);
  return s;
}
