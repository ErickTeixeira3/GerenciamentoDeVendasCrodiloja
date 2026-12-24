// Documento de `Promocoes` e linha do carrinho no formato v1 → domínio de promoções (F2-T04, F2-T10; F13-T07: saiu do
// `src/modulos/promocoes/dominio/legado.ts`, D-97, C). Só as migrações (M010 e o `checkoutLegado.ts`), o golden master
// e os testes do formato v1 o usam.
import { bpDePercentual, centavosDeReais } from '@plataforma/dominio/dinheiro';
import type { LinhaParaPromocao, Promocao } from '@modulos/promocoes/publico/dominio';
import { numeroV1 } from './dinheiro';

type Documento = Readonly<Record<string, unknown>>;

/**
 * Documento de `Promocoes` de hoje → `Promocao`, com os padrões do motor: alvo `categoria`, modo `lote` (qualquer
 * outro valor é tratado como "a partir de"), desconto em R$ (qualquer tipo diferente de `val` é percentual),
 * quantidade mínima pelo menos 1, e `origemIds` ausente, vazio ou com `'todas'` = todas as origens.
 */
export function promocaoDeLegado(doc: Documento): Promocao {
  const origens = Array.isArray(doc['origemIds']) ? (doc['origemIds'] as string[]) : [];
  const tipoDesconto = doc['tipoDesconto'] || 'val';
  const valor = numeroV1(doc['valorDesconto']);
  return {
    id: String(doc['id'] ?? ''),
    nome: String(doc['nome'] ?? ''),
    ativo: doc['ativo'] !== false,
    tipoAlvo: String(doc['tipoAlvo'] || 'categoria'),
    alvoIds: Array.isArray(doc['alvoIds']) ? (doc['alvoIds'] as string[]) : [],
    quantidadeMinima: Math.max(1, Math.trunc(numeroV1(doc['quantidadeMinima'])) || 1),
    modoAplicacao: (doc['modoAplicacao'] || 'lote') === 'lote' ? 'lote' : 'atingiu',
    desconto:
      tipoDesconto === 'val'
        ? { modo: 'valor', centavos: centavosDeReais(valor) }
        : { modo: 'percentual', bp: bpDePercentual(valor) },
    origemIds: origens.length === 0 || origens.includes('todas') ? null : origens,
    ...(typeof doc['ordem'] === 'number' && Number.isFinite(doc['ordem']) ? { ordem: doc['ordem'] } : {}),
  };
}

/** Item do carrinho de hoje (`quantidade`, `subtotal` em reais) → linha da promoção. */
export function linhaDeItemV1(item: Documento): LinhaParaPromocao {
  return {
    produtoId: String(item['produtoId'] ?? ''),
    categoriaId: item['categoriaId'] ? String(item['categoriaId']) : null,
    colecaoId: item['colecaoId'] ? String(item['colecaoId']) : null,
    quantidade: numeroV1(item['quantidade']),
    subtotalCentavos: centavosDeReais(numeroV1(item['subtotal'])),
  };
}
