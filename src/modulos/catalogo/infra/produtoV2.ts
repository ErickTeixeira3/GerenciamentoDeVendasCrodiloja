// Mapper v2 do produto (F6-T02.c; D-29, D-51, D-84): o produto v2 como a tela recebe hoje (com o custo de
// `ProdutosCustos` e o estoque dos depósitos juntados) e como o código novo o vê, e a porta do estoque que o catálogo
// recebe do `app/` (o módulo de estoque está acima; a infra não importa outro módulo, D-72).
import type { Dados, Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { centavos, reaisDeCentavos, type Centavos } from '@plataforma/dominio/dinheiro';
import type { Result } from '@plataforma/dominio/erros';
import type { AoFalhar } from '@plataforma/infra/leitura';
import type { ObjetoDaTelaV1 } from '@plataforma/infra/telaV1';
import type { Produto } from '../dominio/entidades';

/** O produto como a tela o envia (`ProdutosManager`): preços em reais, ids de categoria e coleção. */
export interface ProdutoDaTelaV1 {
  readonly nome: string;
  readonly preco: unknown;
  readonly precoCusto?: unknown;
  readonly categoriaId?: string;
  readonly colecaoId?: string;
  readonly fotoUrl?: string;
  readonly ativo?: unknown;
  readonly estoque?: unknown;
  readonly estoquePorDeposito?: unknown;
}

/** Saldo por depósito e por variante (só os depósitos da loja da sessão). */
export type SaldosDoCatalogo = Readonly<Record<string, Readonly<Record<string, number>>>>;

/** O acerto do campo de estoque do formulário (até a F7-T08, A4), gravado pelo estoque no lote do produto. */
export type AcertoDoCatalogo = (
  escritas: Escritas,
  acerto: { readonly produtoId: string; readonly varianteId: string; readonly delta: number; readonly motivo: string },
) => void;

/** A porta do estoque que o catálogo recebe do `app/` (o `paraOCatalogo` do estoque v2). */
export interface EstoqueDoCatalogoV2 {
  ouvirSaldos(aoMudar: (saldos: SaldosDoCatalogo) => void, aoFalhar: AoFalhar): () => void;
  /** Lê o depósito padrão da loja e devolve quem grava o acerto; sem depósito padrão, falha. */
  prepararAcerto(): Promise<Result<AcertoDoCatalogo>>;
}

export interface OpcoesDoCatalogoV2 {
  readonly estoque: EstoqueDoCatalogoV2;
  /**
   * A conta vê custo (D-29: `ProdutosCustos` só é lida por quem vê custo)? Sem custo, a tela recebe `precoCusto: 0`
   * e a edição não toca no custo. Padrão: vê.
   */
  readonly veCusto?: boolean;
}

/** O produto do formulário, com a miniatura que a tela puder gerar (opcional). */
export type ProdutoDoFormularioV2 = ProdutoDaTelaV1 & { readonly miniatura?: string | null };

/** Quantidade do formulário que não é inteira. */
export const ESTOQUE_INVALIDO = 'catalogo.estoqueInvalido';

const reais = (valor: unknown): number => (typeof valor === 'number' ? reaisDeCentavos(valor as Centavos) : 0);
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

/** O produto v2 como a tela recebe hoje (`subscribeProducts`), com o custo e o estoque juntados. */
export function produtoParaTelaV2(
  id: string,
  dados: Dados,
  custos: Dados | null,
  saldos: SaldosDoCatalogo,
): ObjetoDaTelaV1 {
  const variantes = idsDasVariantes(id, dados);
  const estoquePorDeposito: Record<string, number> = {};
  for (const [depositoId, porVariante] of Object.entries(saldos)) {
    const presentes = variantes.filter((v) => typeof porVariante[v] === 'number');
    if (presentes.length > 0) estoquePorDeposito[depositoId] = presentes.reduce((t, v) => t + (porVariante[v] ?? 0), 0);
  }
  return {
    id,
    nome: textoOu(dados['nome'], 'Produto sem nome'),
    preco: reais(dados['precoCentavos']),
    precoCusto: reais(custosPorVariante(custos)[variantes[0] ?? id]?.custoCentavos),
    categoriaId: textoOu(dados['categoriaId'], ''),
    colecaoId: textoOu(dados['colecaoId'], ''),
    ativo: dados['ativo'] !== false,
    fotoUrl: textoOu(dados['miniatura'], ''),
    temFoto: dados['temFoto'] === true,
    estoque: Object.values(estoquePorDeposito).reduce((t, n) => t + n, 0),
    estoquePorDeposito,
    excluido: dados['excluido'] === true,
    // A versão que a tela viu (F11-T07.c, AF-10): a edição a confere, e uma gravação desatualizada é recusada.
    versao: typeof dados['versao'] === 'number' ? dados['versao'] : null,
  };
}

/** O produto v2 como o código novo o vê (a foto é a miniatura). */
export const produtoDeV2 = (id: string, dados: Dados): Produto => ({
  id,
  nome: textoOu(dados['nome'], 'Produto sem nome'),
  precoCentavos: (typeof dados['precoCentavos'] === 'number' ? dados['precoCentavos'] : 0) as Centavos,
  categoriaId: textoOu(dados['categoriaId'], '') || null,
  colecaoId: textoOu(dados['colecaoId'], '') || null,
  ativo: dados['ativo'] !== false,
  excluido: dados['excluido'] === true,
  fotoUrl: textoOu(dados['miniatura'], '') || null,
});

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
