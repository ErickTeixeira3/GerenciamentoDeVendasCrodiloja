// Documento de `RegrasPreco` e produto no formato v1 → domínio de precificação (F2-T03, F2-T10; F13-T07: saiu do
// `src/modulos/precificacao/dominio/legado.ts`, D-97, C). Só as migrações (M009 e o `checkoutLegado.ts`), o golden
// master e os testes do formato v1 o usam.
import { centavosDeReais, type Centavos } from '@plataforma/dominio/dinheiro';
import type { ItemPrecificavel, OrigemPreco, RegraDePreco } from '@modulos/precificacao/publico/dominio';
import { ajusteDeLegado } from './dinheiro';

type Documento = Readonly<Record<string, unknown>>;

/**
 * Mapa de preços de hoje (reais) → centavos, com a mesma aceitação do `getEffectiveProductPriceDetails`: a chave
 * presente com `Number(valor) >= 0` vale (inclusive `null`, que vira 0); `NaN` e negativo são ignorados.
 */
function precosDeLegado(mapa: unknown): Record<string, Centavos> {
  const saida: Record<string, Centavos> = {};
  if (!mapa || typeof mapa !== 'object') return saida;
  for (const [id, valor] of Object.entries(mapa as Documento)) {
    if (valor === undefined) continue;
    const n = Number(valor);
    if (!Number.isNaN(n) && n >= 0) saida[id] = centavosDeReais(n);
  }
  return saida;
}

/** Ajuste de hoje `{ tipo, valor }`, que só vale com `valor > 0` (comissão e desconto padrão da regra). */
function ajustePositivo(config: unknown) {
  const c = config as { tipo?: unknown; valor?: unknown } | null | undefined;
  return c && Number(c.valor) > 0 ? ajusteDeLegado(c.tipo, c.valor) : null;
}

/** Documento de `RegrasPreco` de hoje → `RegraDePreco`. */
export function regraDeLegado(doc: Documento): RegraDePreco {
  return {
    id: typeof doc['id'] === 'string' ? doc['id'] : '',
    origemId: String(doc['origemId'] || doc['eventoId'] || ''),
    origemNome: typeof doc['origemNome'] === 'string' && doc['origemNome'] ? doc['origemNome'] : null,
    ativo: doc['ativo'] !== false,
    comissao: ajustePositivo(doc['comissaoPadrao']),
    descontoPadrao: ajustePositivo(doc['descontoPadrao']),
    precosPorProduto: precosDeLegado(doc['precosPorProduto']),
    precosPorColecao: precosDeLegado(doc['precosPorColecao']),
    precosPorCategoria: precosDeLegado(doc['precosPorCategoria']),
  };
}

const ORIGEM_V1: Readonly<Record<OrigemPreco, string>> = {
  TABELA: 'TABELA_PADRAO',
  REGRA_PRODUTO: 'REGRA_ORIGEM_PRODUTO',
  REGRA_COLECAO: 'REGRA_ORIGEM_COLECAO',
  REGRA_CATEGORIA: 'REGRA_ORIGEM_CATEGORIA',
  MANUAL: 'EDICAO_MANUAL',
};

/** `origemPreco` como é gravado hoje nos itens da venda. */
export function origemPrecoV1(origem: OrigemPreco): string {
  return ORIGEM_V1[origem];
}

/** Produto de hoje (`preco` em reais, `categoriaId` e `colecaoId` normalizados pelo service) → item da cadeia. */
export function itemPrecificavelDeProdutoV1(produto: Documento): ItemPrecificavel {
  return {
    produtoId: String(produto['id'] ?? ''),
    precoTabelaCentavos: centavosDeReais(Number(produto['preco']) || 0),
    categoriaId: produto['categoriaId'] ? String(produto['categoriaId']) : null,
    colecaoId: produto['colecaoId'] ? String(produto['colecaoId']) : null,
  };
}
