// Entidades do catálogo como o código novo as vê (F3-T02, F13-T01): ids em texto e dinheiro em centavos. O formato
// gravado só aparece nos mappers da infra; a sessão guarda estas entidades (D-84, D-97).
import type { Centavos } from '@plataforma/dominio/dinheiro';

export interface ClassificacaoDoCatalogo {
  readonly id: string;
  readonly nome: string;
  readonly excluido: boolean;
}

export type Categoria = ClassificacaoDoCatalogo;
export type Colecao = ClassificacaoDoCatalogo;

export interface Produto {
  readonly id: string;
  readonly nome: string;
  readonly precoCentavos: Centavos;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
  readonly ativo: boolean;
  readonly excluido: boolean;
  /** A miniatura (data URL), ou `null`. */
  readonly fotoUrl: string | null;
  /** Há foto inteira em `FotosProdutos`, lida sob demanda (D-21). */
  readonly temFoto: boolean;
  /** A versão lida (F11-T07.c, AF-10): a edição a confere. `null` num documento sem versão. */
  readonly versao: number | null;
  /** As variantes (D-51); a do produto simples tem o id do produto. */
  readonly varianteIds: readonly string[];
  /** O custo da 1ª variante, de `ProdutosCustos` (só para quem vê custo, D-29); `null` sem custo. */
  readonly custoCentavos: Centavos | null;
}

/**
 * O que o formulário grava num produto (F13-T02): o dinheiro em centavos, sem ida e volta em reais. Os campos que
 * faltam ficam como o formulário de hoje os manda vazios (sem categoria, sem coleção, sem foto, custo zero, ativo).
 */
export interface DadosDoProduto {
  readonly nome: string;
  readonly precoCentavos: Centavos;
  /** Só é gravado para quem vê custo (D-29). */
  readonly custoCentavos?: Centavos;
  readonly categoriaId?: string | null;
  readonly colecaoId?: string | null;
  /** Sem o campo, a edição não mexe na situação. */
  readonly ativo?: boolean;
  /** A foto inteira (data URL); vazio ou `null` = sem foto. */
  readonly fotoUrl?: string | null;
  /** A miniatura que o aparelho gerou (opcional; sem ela, a infra usa a própria foto se couber). */
  readonly miniatura?: string | null;
  /** O estoque com que o produto nasce, no depósito padrão (só na criação). */
  readonly estoqueInicial?: number;
}

/** Saldo por depósito e por variante, só dos depósitos da loja (o estoque, acima, é quem entrega; D-73). */
export type SaldosDoCatalogo = Readonly<Record<string, Readonly<Record<string, number>>>>;
