// Formato de hoje (v1) → domínio de promoções (F2-T04, F2-T10). Vai para o mapper v1 na F3-T02.
import { bpDePercentual, centavosDeReais } from '@plataforma/dominio/dinheiro';
import { numeroV1 } from '@plataforma/dominio/dinheiroLegado';
import type { LinhaParaPromocao, Promocao } from './promocao';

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
