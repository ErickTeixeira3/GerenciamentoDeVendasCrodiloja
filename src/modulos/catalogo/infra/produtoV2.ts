// Mapper v2 do produto (F6-T02.c, F13-T01; D-29, D-51, D-84): o produto v2 como o código novo o vê (com o custo de
// `ProdutosCustos` juntado), e a porta do estoque que o catálogo recebe do `app/` (o módulo de estoque está acima; a
// infra não importa outro módulo, D-72). O formulário grava `DadosDoProduto`, em centavos (F13-T02).
import type { Dados, Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { centavos, type Centavos } from '@plataforma/dominio/dinheiro';
import type { Result } from '@plataforma/dominio/erros';
import type { Produto } from '../dominio/entidades';

/** O acerto do campo de estoque do formulário (até a F7-T08, A4), gravado pelo estoque no lote do produto. */
export type AcertoDoCatalogo = (
  escritas: Escritas,
  acerto: { readonly produtoId: string; readonly varianteId: string; readonly delta: number; readonly motivo: string },
) => void;

/**
 * A porta do estoque que o catálogo recebe do `app/` (o `paraOCatalogo` do estoque v2). Os saldos da tela são uma
 * coleção da sessão do próprio estoque desde a F13-T01 (um listener por coleção, §4.4).
 */
export interface EstoqueDoCatalogoV2 {
  /** Lê o depósito padrão da loja e devolve quem grava o acerto; sem depósito padrão, falha. */
  prepararAcerto(): Promise<Result<AcertoDoCatalogo>>;
}

export interface OpcoesDoCatalogoV2 {
  readonly estoque: EstoqueDoCatalogoV2;
  /**
   * A conta vê custo (D-29: `ProdutosCustos` só é lida por quem vê custo)? Sem custo, o produto chega com
   * `custoCentavos: null` e a edição não toca no custo. Padrão: vê.
   */
  readonly veCusto?: boolean;
}

/** Quantidade do formulário que não é inteira. */
export const ESTOQUE_INVALIDO = 'catalogo.estoqueInvalido';

export const textoOu = (valor: unknown, padrao: string): string =>
  typeof valor === 'string' && valor ? valor : padrao;

export const idsDasVariantes = (produtoId: string, dados: Dados): string[] => {
  const variantes = Array.isArray(dados['variantes']) ? (dados['variantes'] as { id?: unknown }[]) : [];
  const ids = variantes.map((v) => v.id).filter((id): id is string => typeof id === 'string');
  return ids.length > 0 ? ids : [produtoId];
};

type PorVariante = Readonly<Record<string, { readonly custoCentavos?: unknown; readonly historico?: unknown }>>;
export const custosPorVariante = (custos: Dados | null | undefined): PorVariante =>
  (custos?.['porVariante'] ?? {}) as PorVariante;

/**
 * O produto v2 como o código novo o vê (a foto é a miniatura), com o custo da 1ª variante de `ProdutosCustos`
 * (`custos` é o documento do produto, ou `null` para quem não vê custo ou sem custo gravado).
 */
export function produtoDeV2(id: string, dados: Dados, custos: Dados | null = null): Produto {
  const varianteIds = idsDasVariantes(id, dados);
  const custo = custosPorVariante(custos)[varianteIds[0] ?? id]?.custoCentavos;
  return {
    id,
    nome: textoOu(dados['nome'], 'Produto sem nome'),
    precoCentavos: (typeof dados['precoCentavos'] === 'number' ? dados['precoCentavos'] : 0) as Centavos,
    categoriaId: textoOu(dados['categoriaId'], '') || null,
    colecaoId: textoOu(dados['colecaoId'], '') || null,
    ativo: dados['ativo'] !== false,
    excluido: dados['excluido'] === true,
    fotoUrl: textoOu(dados['miniatura'], '') || null,
    temFoto: dados['temFoto'] === true,
    // A versão que a tela viu (F11-T07.c, AF-10): a edição a confere, e uma gravação desatualizada é recusada.
    versao: typeof dados['versao'] === 'number' ? dados['versao'] : null,
    varianteIds,
    custoCentavos: typeof custo === 'number' ? (custo as Centavos) : null,
  };
}

/** Versão histórica de um produto em `Produtos/{id}/Versoes/{n}` (F7-T04, §5.7). */
export interface ProdutoVigenteV2 {
  readonly produtoId: string;
  readonly versao: number;
  readonly nome: string;
  readonly precoTabelaCentavos: Centavos;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
  readonly ativo: boolean;
  readonly tipo: string;
  readonly unidade: string;
}

export function produtoVigenteDeV2(id: string, dados: Dados): ProdutoVigenteV2 {
  const variantes = Array.isArray(dados['variantes']) ? (dados['variantes'] as { unidade?: unknown }[]) : [];
  return {
    produtoId: id,
    versao: Number(dados['versao']) || 1,
    nome: textoOu(dados['nome'], 'Produto sem nome'),
    precoTabelaCentavos: centavos(Number(dados['precoCentavos']) || 0),
    categoriaId: textoOu(dados['categoriaId'], '') || null,
    colecaoId: textoOu(dados['colecaoId'], '') || null,
    ativo: dados['ativo'] !== false,
    tipo: textoOu(dados['tipo'], 'simples'),
    unidade: textoOu(variantes[0]?.unidade, 'un'),
  };
}
