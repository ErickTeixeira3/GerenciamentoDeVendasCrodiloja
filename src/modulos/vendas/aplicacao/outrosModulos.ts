// O que a venda lê dos outros módulos (F14-T07.a; D-104, AF-33, AF-53; plano §4.3, D-72): portas que a infra de cada
// módulo dono implementa (o `paraAVenda` dela) e que o `app/` liga. A `vendas/infra` não lê mais os campos gravados
// das coleções dos outros módulos: se o formato de um deles muda, só a infra dele muda. O registro e a edição leem
// só do cache do aparelho, sem rede (§4.6, passo 1).
import type { ProdutoParaBaixa } from '@modulos/catalogo/publico/dominio';
import type { ContadoresV2 } from '@plataforma/aplicacao/documentosV2';
import type { Centavos } from '@plataforma/dominio/dinheiro';
import type { RegistroDeCustoHistorico } from '../dominio/checkout/lucro';

/** O produto de uma linha: o que a venda grava dele (versão, tipo e unidade) e o que a baixa do estoque usa. */
export interface ProdutoDaVenda extends ProdutoParaBaixa {
  /** A versão lida (o `produtoVersao` da linha), ou `null` num documento sem versão válida. */
  readonly versao: number | null;
  /** A unidade da 1ª variante (a variante única do produto simples, D-51). */
  readonly unidade: string;
}

/** O custo de uma variante (D-29): o de hoje e o histórico, para o custo vigente na data da venda. */
export interface CustoDaVariante {
  readonly custoCentavos: Centavos;
  readonly historico: readonly RegistroDeCustoHistorico[];
}

/** Os custos de um produto, por variante. */
export type CustosDoProduto = ReadonlyMap<string, CustoDaVariante>;

export interface CatalogoParaAVenda {
  /** Os nomes das categorias (id → nome), do cache. */
  nomesDasCategorias(): Promise<ReadonlyMap<string, string>>;
  /** Os nomes das coleções (id → nome), do cache. */
  nomesDasColecoes(): Promise<ReadonlyMap<string, string>>;
  /** Os produtos das linhas que estão no cache; o que não está fica de fora. */
  produtosDasLinhas(ids: readonly string[]): Promise<ReadonlyMap<string, ProdutoDaVenda>>;
  /**
   * Os custos dos produtos (id do produto → custos), do cache e, com ele vazio, do servidor (o histórico). Quem não vê
   * custo recebe a lista vazia (D-29).
   */
  custosDosProdutos(): Promise<ReadonlyMap<string, CustosDoProduto>>;
}

export interface PrecificacaoParaAVenda {
  /** A versão gravada da regra de preço, do cache; `null` sem a regra ou sem versão válida. */
  versaoDaRegra(regraId: string): Promise<number | null>;
}

export interface PromocaoDaVenda {
  readonly id: string;
  readonly versao: number;
}

export interface PromocoesParaAVenda {
  /** As promoções ativas e não excluídas, com a versão gravada, em ordem de id (o `contextoPreco.promocoes`). */
  promocoesAtivas(): Promise<readonly PromocaoDaVenda[]>;
}

export interface PagamentosParaAVenda {
  /** A versão gravada das formas de pagamento da loja, do cache; `null` sem o documento ou sem versão válida. */
  versaoDasFormas(): Promise<number | null>;
}

export interface EstoqueParaAVenda {
  /** O contador `Estoques`, para as baixas no lote da venda. */
  readonly estoques: ContadoresV2;
  /** O depósito padrão da loja (a origem sem depósito vende dele). */
  depositoPadrao(): Promise<string | null>;
  /** O nome gravado do depósito, do cache; `null` sem ele. */
  nomeDoDeposito(depositoId: string): Promise<string | null>;
}

/** Tudo o que a venda lê dos outros módulos, ligado no `app/`. */
export interface OutrosModulosParaAVenda {
  readonly catalogo: CatalogoParaAVenda;
  readonly precificacao: PrecificacaoParaAVenda;
  readonly promocoes: PromocoesParaAVenda;
  readonly pagamentos: PagamentosParaAVenda;
  readonly estoque: EstoqueParaAVenda;
}
