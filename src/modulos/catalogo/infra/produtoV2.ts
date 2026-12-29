// Mapper v2 do produto (F6-T02.c, F13-T01; D-29, D-51, D-84): o produto v2 como o código novo o vê (com o custo de
// `ProdutosCustos` juntado), e as opções do repositório, com a porta do estoque que o catálogo recebe do `app/` (o
// módulo de estoque está acima; a infra não importa outro módulo, D-72). A porta e os leitores do formato gravado ficam
// em `aplicacao/produtos.ts` desde a F14-T07.b. O formulário grava `DadosDoProduto`, em centavos (F13-T02).
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { centavos, type Centavos } from '@plataforma/dominio/dinheiro';
import { custosPorVariante, idsDasVariantes, textoOu, type EstoqueDoCatalogoV2 } from '../aplicacao/produtos';
import type { Produto } from '../dominio/entidades';

export interface OpcoesDoCatalogoV2 {
  readonly estoque: EstoqueDoCatalogoV2;
  /**
   * A conta vê custo (D-29: `ProdutosCustos` só é lida por quem vê custo)? Sem custo, o produto chega com
   * `custoCentavos: null` e a edição não toca no custo. Padrão: vê.
   */
  readonly veCusto?: boolean;
}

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
