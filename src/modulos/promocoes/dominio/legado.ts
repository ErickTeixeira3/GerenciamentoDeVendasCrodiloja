// Formato de hoje (v1) → domínio de promoções (F2-T04, F2-T10). Vai para o mapper v1 na F3-T02.
import { bp, bpDePercentual, centavos, centavosDeReais, type Ajuste } from '@plataforma/dominio/dinheiro';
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
    ...(typeof doc['ordem'] === 'number' && Number.isFinite(doc['ordem']) ? { ordem: doc['ordem'] } : {}),
  };
}

/** Documento v2 de `Promocoes/{id}` ou `Versoes/{n}` (em centavos, bp e `escopo`) → `Promocao`. */
export function promocaoDeDocumentoV2(id: string, doc: Documento): Promocao {
  const escopo = (doc['escopo'] && typeof doc['escopo'] === 'object' ? doc['escopo'] : {}) as Documento;
  const ajuste = (raw: unknown): Ajuste => {
    const a = (raw && typeof raw === 'object' ? raw : {}) as Documento;
    if (a['modo'] === 'percentual') {
      return { modo: 'percentual', bp: bp(Math.max(0, Math.round(Number(a['bp']) || 0))) };
    }
    return { modo: 'valor', centavos: centavos(Math.max(0, Math.round(Number(a['centavos']) || 0))) };
  };
  return {
    id,
    nome: String(doc['nome'] ?? ''),
    ativo: doc['ativo'] !== false,
    tipoAlvo: String(doc['tipoAlvo'] || 'categoria'),
    alvoIds: Array.isArray(doc['alvoIds']) ? (doc['alvoIds'] as string[]) : [],
    quantidadeMinima: Math.max(1, Math.trunc(Number(doc['quantidadeMinima'])) || 1),
    modoAplicacao: doc['modoAplicacao'] === 'atingiu' ? 'atingiu' : 'lote',
    desconto: ajuste(doc['desconto']),
    origemIds: Array.isArray(escopo['origemIds']) ? (escopo['origemIds'] as string[]) : null,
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
