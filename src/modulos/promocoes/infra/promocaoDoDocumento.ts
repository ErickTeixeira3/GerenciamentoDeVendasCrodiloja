// O documento gravado de `Promocoes/{id}` ou `Versoes/{n}` → `Promocao` (F6-T02; F13-T07: saiu do
// `dominio/legado.ts`, porque ler o formato gravado é papel da infra, AF-33): o desconto em centavos ou bp e as origens
// do `escopo` (`null` = todas).
import { bp, centavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import type { Promocao } from '../dominio/promocao';

type Documento = Readonly<Record<string, unknown>>;

/**
 * Documento v2 de `Promocoes/{id}` ou `Versoes/{n}` (em centavos, bp e `escopo`) → `Promocao`. O `modoAplicacao` fica
 * como está gravado (enum aberto, D-64): sem a estratégia dele, a promoção não é calculada, em vez de valer como "lote"
 * (F15-T05.g, AF-76).
 */
export function promocaoDoDocumento(id: string, doc: Documento): Promocao {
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
    modoAplicacao: String(doc['modoAplicacao'] || 'lote'),
    desconto: ajuste(doc['desconto']),
    origemIds: Array.isArray(escopo['origemIds']) ? (escopo['origemIds'] as string[]) : null,
    ...(typeof doc['ordem'] === 'number' && Number.isFinite(doc['ordem']) ? { ordem: doc['ordem'] } : {}),
  };
}
