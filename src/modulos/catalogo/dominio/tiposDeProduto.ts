// Tipos de produto (F2-T13; D-63; E-11 preparada; plano §5.2 `Produtos.tipo`, `controlaEstoque`, `componentes`).
//
// O tipo decide o que uma venda baixa do estoque. Hoje só existe `simples`: baixa a própria variante, se o produto
// controla estoque. Um kit (baixa os componentes) ou um serviço entram registrando um tipo, sem mudar o estoque nem a
// venda. A função não é construída agora (E-11): só o ponto de encaixe e o teste.
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import type { Quantidade } from '@plataforma/dominio/quantidade';

export interface ComponenteDoProduto {
  readonly varianteId: string;
  /** Por unidade do produto. */
  readonly quantidade: Quantidade;
}

/** O que o tipo precisa saber do produto. */
export interface ProdutoParaBaixa {
  readonly tipo: string;
  readonly controlaEstoque: boolean;
  readonly componentes: readonly ComponenteDoProduto[];
}

/** Uma variante e a quantidade **total** que sai do estoque por uma linha da venda. */
export interface BaixaDeVariante {
  readonly varianteId: string;
  readonly quantidade: Quantidade;
}

export interface TipoDeProduto {
  /** O que sai do estoque quando se vende `quantidade` da variante. */
  baixa(produto: ProdutoParaBaixa, varianteId: string, quantidade: Quantidade): BaixaDeVariante[];
}

export const TIPO_PADRAO = 'simples';

export function criarTiposDeProdutoV1(): Registro<TipoDeProduto> {
  return criarRegistro<TipoDeProduto>('catalogo.tiposDeProduto').registrar(TIPO_PADRAO, {
    baixa: (produto, varianteId, quantidade) => (produto.controlaEstoque ? [{ varianteId, quantidade }] : []),
  });
}

/**
 * O tipo do produto; tipo desconhecido é um erro de configuração (o registro diz qual falta). O registro vem montado
 * da raiz de composição (F14-T02.b, plano §4.8), com os tipos que as extensões registraram.
 */
export const tipoDoProduto = (produto: ProdutoParaBaixa, tipos: Registro<TipoDeProduto>): TipoDeProduto =>
  tipos.exigir(produto.tipo || TIPO_PADRAO);
