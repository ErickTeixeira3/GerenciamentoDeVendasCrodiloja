// Entidades de teste para as telas (F13-T02 a F13-T04; D-97, B): os mesmos cenários de antes, agora como as entidades que a
// sessão guarda, com o dinheiro em centavos. Só os campos que o teste dá mudam; o resto tem o valor de um documento
// v2 simples e ativo.
import type { ClassificacaoDoCatalogo, Produto } from '@modulos/catalogo/publico/dominio';
import type { Deposito } from '@modulos/estoque/publico/dominio';
import type { Origem } from '@modulos/origens/publico/dominio';
import {
  type AjusteDaForma,
  type ConfigDaForma,
  type ConfigDePagamentos,
  type ConfiguracaoDasFormas,
} from '@modulos/pagamentos/publico/dominio';
import type { DadosDaRegra, RegraCadastrada } from '@modulos/precificacao/publico/dominio';
import type { DadosDaPromocao, PromocaoCadastrada } from '@modulos/promocoes/publico/dominio';
import { bp, centavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import { criarStoreDeColecao, type StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import { REGISTROS } from './registros';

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

/** Uma origem da loja (F13-T04); sem depósito = o padrão. */
export const origemDeTeste = (
  id: string,
  nome: string,
  depositoId: string | null = null,
  excluido = false,
): Origem => ({
  id,
  nome,
  depositoId,
  excluido,
});

/** `pct(10)` = 10% (1.000 bp); `reais(5)` = R$ 5,00 (500 centavos). */
export const pct = (percentual: number): Ajuste => ({ modo: 'percentual', bp: bp(Math.round(percentual * 100)) });
export const reais = (valor: number): Ajuste => ({ modo: 'valor', centavos: centavos(Math.round(valor * 100)) });

type PrecosDeTeste = Readonly<Record<string, number>>;
type RegraDeTeste = Partial<Omit<DadosDaRegra, 'precosPorProduto' | 'precosPorColecao' | 'precosPorCategoria'>> & {
  readonly precosPorProduto?: PrecosDeTeste;
  readonly precosPorColecao?: PrecosDeTeste;
  readonly precosPorCategoria?: PrecosDeTeste;
};

const emCentavos = (precos: PrecosDeTeste = {}) =>
  Object.fromEntries(Object.entries(precos).map(([id, c]) => [id, centavos(c)]));

/** O que a tela de regras grava (F13-T04), com os preços em centavos; sem ajustes e sem preços, ativa. */
export const dadosDaRegra = (origemId: string, r: RegraDeTeste = {}): DadosDaRegra => ({
  nome: `Regra - ${origemId}`,
  ativo: true,
  comissao: null,
  descontoPadrao: null,
  ...r,
  origemId,
  precosPorProduto: emCentavos(r.precosPorProduto),
  precosPorColecao: emCentavos(r.precosPorColecao),
  precosPorCategoria: emCentavos(r.precosPorCategoria),
});

/** A regra como a sessão a guarda (o id é o da origem, M4). */
export const regraDeTeste = (
  origemId: string,
  r: RegraDeTeste & { readonly excluido?: boolean } = {},
): RegraCadastrada => {
  const { excluido = false, ...dados } = r;
  return { ...dadosDaRegra(origemId, dados), id: origemId, origemNome: null, excluido };
};

/** O que a tela de promoções grava (F13-T04): por padrão, "Leve 3" de uma categoria, 10% em todas as origens. */
export const dadosDaPromocao = (p: Partial<DadosDaPromocao> = {}): DadosDaPromocao => ({
  nome: 'Leve 3',
  ativo: true,
  tipoAlvo: 'categoria',
  alvoIds: ['c1'],
  quantidadeMinima: 3,
  modoAplicacao: 'lote',
  desconto: pct(10),
  origemIds: null,
  ...p,
});

/** A promoção como a sessão a guarda. */
export const promocaoDeTeste = (
  id: string,
  p: Partial<DadosDaPromocao> & { readonly excluido?: boolean } = {},
): PromocaoCadastrada => {
  const { excluido = false, ...dados } = p;
  return { ...dadosDaPromocao(dados), id, excluido };
};

const DESLIGADO: AjusteDaForma = { ativo: false, ajuste: pct(0) };

/** A configuração das formas que a aba grava (F13-T04): as 4 formas, desligadas salvo as dadas. */
export const configDeTeste = (formas: Readonly<Record<string, Partial<ConfigDaForma>>> = {}): ConfigDePagamentos =>
  Object.fromEntries(
    REGISTROS.formasDePagamento.chaves().map((id) => [id, { taxa: DESLIGADO, desconto: DESLIGADO, ...formas[id] }]),
  );

/** As formas como a sessão as guarda (habilitadas), só as dadas. */
export const formasGravadas = (formas: Readonly<Record<string, Partial<ConfigDaForma>>>): ConfiguracaoDasFormas =>
  Object.fromEntries(
    Object.entries(formas).map(([id, f]) => [id, { habilitado: true, taxa: DESLIGADO, desconto: DESLIGADO, ...f }]),
  );

/** Uma store já carregada com o valor. */
export function storeCarregada<T>(valor: T): StoreDeColecao<T> {
  const s = criarStoreDeColecao<T>(valor);
  s.receber(valor);
  return s;
}
