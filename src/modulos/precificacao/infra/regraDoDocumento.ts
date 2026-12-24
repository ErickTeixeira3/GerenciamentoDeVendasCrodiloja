// O documento gravado de `RegrasPreco/{origemId}` ou `Versoes/{n}` → `RegraDePreco` (F6-T02; F13-T07: saiu do
// `dominio/legado.ts`, porque ler o formato gravado é papel da infra, AF-33). A venda usa a regra assim: os ajustes de
// valor zero viram `null`, e os preços inválidos ou negativos ficam de fora.
import { bp, centavos, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
import type { RegraDePreco } from '../dominio/regra';

type Documento = Readonly<Record<string, unknown>>;

/** Documento v2 de `RegrasPreco/{origemId}` ou `Versoes/{n}` (em centavos e bp) → `RegraDePreco`. */
export function regraDoDocumento(id: string, doc: Documento): RegraDePreco {
  const ajuste = (raw: unknown): Ajuste | null => {
    if (!raw || typeof raw !== 'object') return null;
    const a = raw as Documento;
    if (a['modo'] === 'percentual') {
      const valor = Math.round(Number(a['bp']) || 0);
      return valor > 0 ? { modo: 'percentual', bp: bp(valor) } : null;
    }
    if (a['modo'] === 'valor') {
      const valor = Math.round(Number(a['centavos']) || 0);
      return valor > 0 ? { modo: 'valor', centavos: centavos(valor) } : null;
    }
    return null;
  };
  const mapaCentavos = (mapa: unknown): Record<string, Centavos> => {
    const out: Record<string, Centavos> = {};
    if (!mapa || typeof mapa !== 'object') return out;
    for (const [k, v] of Object.entries(mapa as Documento)) {
      if (v === undefined || v === null || typeof v === 'boolean') continue;
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0) out[k] = centavos(Math.round(n));
    }
    return out;
  };
  return {
    id,
    origemId: id,
    origemNome: typeof doc['origemNome'] === 'string' && doc['origemNome'] ? doc['origemNome'] : null,
    ativo: doc['ativo'] !== false,
    comissao: ajuste(doc['comissao']),
    descontoPadrao: ajuste(doc['descontoPadrao']),
    precosPorProduto: mapaCentavos(doc['precosPorProdutoCentavos']),
    precosPorColecao: mapaCentavos(doc['precosPorColecaoCentavos']),
    precosPorCategoria: mapaCentavos(doc['precosPorCategoriaCentavos']),
  };
}
