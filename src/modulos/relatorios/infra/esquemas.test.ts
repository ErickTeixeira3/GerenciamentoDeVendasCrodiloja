// Contrato do esquema v2 dos resumos do dia (F6-T01.b; D-68, M11). F11-T06: a `schemaVersao` 3 traz
// `semRegraCentavos` (AF-07), a 2 sem ele continua aceita, e a primeira venda de R$ 0 do dia cabe no esquema (AF-38).
import { describe, expect, it } from 'vitest';

import { CONTADOR_NEUTRO, conferirContratoDoEsquema } from '../../../../tests/suporte/esquemas';
import { diferencaDoResumo, type DeltasDoResumo } from '../dominio/resumoDoDia';
import { ESQUEMA_DO_RESUMO, SCHEMA_VERSAO_DO_RESUMO } from './esquemas';

const FATIA = { vendas: 1, itensQtd: 2, totalCentavos: 7000, subtotalTabelaCentavos: 10000, semRegraCentavos: 8000 };
const VAZIA = { vendas: 0, itensQtd: 0, totalCentavos: 0, subtotalTabelaCentavos: 0, semRegraCentavos: 0 };
const { semRegraCentavos: _semRegra, ...FATIA_V2 } = FATIA;

const RESUMO = {
  ...CONTADOR_NEUTRO,
  schemaVersao: SCHEMA_VERSAO_DO_RESUMO,
  vendas: 1,
  canceladas: 0,
  itensQtd: 2,
  subtotalCentavos: 8000,
  subtotalTabelaCentavos: 10000,
  semRegraCentavos: 8000,
  descontoCentavos: 1000,
  totalCentavos: 7000,
  taxaCentavos: 0,
  comissaoCentavos: 700,
  porOrigem: { o1: FATIA },
  porEdicao: {},
  porPagamento: { pix: FATIA },
  porCategoria: { c1: FATIA },
  porColecao: {},
  porVendedor: { 'uid-1': FATIA },
  semCategoria: VAZIA,
  semColecao: FATIA,
};

/** O documento que os incrementos criam do nada (o primeiro do dia), como o Firestore faria com `increment`. */
function criado(deltas: DeltasDoResumo): Record<string, unknown> {
  return Object.fromEntries(Object.entries(deltas).map(([campo, d]) => [campo, typeof d === 'number' ? d : criado(d)]));
}

describe('esquema v2 dos resumos (contrato)', () => {
  it('Resumos/{dia}: totais e fatias; sem custo', () => {
    conferirContratoDoEsquema(ESQUEMA_DO_RESUMO, RESUMO, {
      vendas: -1,
      semRegraCentavos: 1.5,
      porOrigem: { o1: { ...FATIA, custoCentavos: 1 } },
      porCategoria: { c1: { ...FATIA, semRegraCentavos: 'x' } },
      semColecao: null,
    });
  });

  it('semRegraCentavos negativo (transição antes do recálculo) é aceito: não barra o cancelamento', () => {
    expect(ESQUEMA_DO_RESUMO.safeParse({ ...RESUMO, semRegraCentavos: -2300 }).success).toBe(true);
  });

  it('schemaVersao 2, sem semRegraCentavos, continua aceita (D-64: o recálculo a converte)', () => {
    const { semRegraCentavos: _total, ...semOTotal } = RESUMO;
    const v2 = {
      ...semOTotal,
      schemaVersao: 2,
      porOrigem: { o1: FATIA_V2 },
      porPagamento: { pix: FATIA_V2 },
      porCategoria: { c1: FATIA_V2 },
      porVendedor: { 'uid-1': FATIA_V2 },
      semCategoria: { vendas: 0, itensQtd: 0, totalCentavos: 0, subtotalTabelaCentavos: 0 },
      semColecao: FATIA_V2,
    };
    expect(ESQUEMA_DO_RESUMO.safeParse(v2).success).toBe(true);
  });

  it('a primeira venda de R$ 0 de uma categoria no dia cria um resumo dentro do esquema (AF-38)', () => {
    const [d] = diferencaDoResumo(
      null,
      {
        status: 'ativa',
        registradaEm: new Date('2026-12-15T15:00:00Z'),
        vendedorUid: 'u1',
        origemId: 'feira',
        edicaoId: null,
        pagamentos: [{ forma: 'pix' }],
        itens: [
          {
            categoriaId: 'brindes',
            colecaoId: null,
            quantidade: 1,
            precoTabelaCentavos: 0,
            subtotalCentavos: 0,
            totalCentavos: 0,
          },
        ],
        subtotalCentavos: 0,
        descontoCentavos: 0,
        totalCentavos: 0,
        taxaCentavos: 0,
        comissaoCentavos: 0,
        itensQtd: 1,
      },
      'America/Sao_Paulo',
    );
    const documento: Record<string, unknown> = {
      ...CONTADOR_NEUTRO,
      schemaVersao: SCHEMA_VERSAO_DO_RESUMO,
      ...criado(d?.deltas ?? {}),
    };
    const lido = ESQUEMA_DO_RESUMO.safeParse(documento);
    expect(lido.error).toBeUndefined();
    expect(lido.success).toBe(true);
    expect((documento['porCategoria'] as Record<string, unknown>)['brindes']).toMatchObject({ totalCentavos: 0 });
  });
});
