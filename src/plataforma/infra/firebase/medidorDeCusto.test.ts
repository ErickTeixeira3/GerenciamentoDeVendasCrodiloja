// O medidor de custo do emulador (F14-T04.a): o que o Firestore cobraria por consulta, listener, contagem e escrita.
import { describe, expect, it } from 'vitest';

import { criarMedidorDeCusto, MEDINDO, medirEscrita, medirOuvinte } from './medidorDeCusto';

type Mudanca = 'added' | 'modified' | 'removed' | 'local';
type RetratoDeConsulta = Parameters<ReturnType<ReturnType<typeof criarMedidorDeCusto>['ouvinte']>>[0];

const consulta = (fromCache: boolean, size: number, mudancas: readonly Mudanca[] = []) =>
  ({
    metadata: { fromCache, hasPendingWrites: false },
    size,
    docChanges: () =>
      mudancas.map((m) => ({
        type: m === 'local' ? 'modified' : m,
        doc: { metadata: { hasPendingWrites: m === 'local' } },
      })),
  }) as unknown as RetratoDeConsulta;
const documento = (fromCache: boolean, hasPendingWrites = false) =>
  ({ metadata: { fromCache, hasPendingWrites } }) as unknown as RetratoDeConsulta;

describe('medidor de custo', () => {
  it('consulta e leitura avulsa: o resultado do servidor, no mínimo 1; o cache não custa', () => {
    const m = criarMedidorDeCusto();
    m.leitura('Vendas', consulta(false, 25));
    m.leitura('Vendas', consulta(false, 0));
    m.leitura('Vendas', consulta(true, 40));
    m.leitura('Uso', documento(false));
    m.leitura('Uso', documento(true));
    expect(m.ler()).toEqual({ leituras: { Vendas: 26, Uso: 1 }, pedidos: { Vendas: 2, Uso: 1 }, escritas: {} });
  });

  it('contagem: 1 leitura a cada 1.000 entradas, no mínimo 1', () => {
    const m = criarMedidorDeCusto();
    m.contagem('Vendas', 0);
    m.contagem('Vendas', 2500);
    expect(m.ler().leituras).toEqual({ Vendas: 4 });
    expect(m.ler().pedidos).toEqual({ Vendas: 2 });
  });

  it('listener: o 1º retrato, mesmo do cache, custa o resultado inteiro; depois, só o que mudou no servidor', () => {
    const m = criarMedidorDeCusto();
    const ouvir = m.ouvinte('Produtos');
    ouvir(consulta(true, 6, ['added', 'added']));
    ouvir(consulta(false, 6, []));
    ouvir(consulta(true, 7, ['added']));
    ouvir(consulta(false, 7, ['added', 'modified', 'removed', 'local']));
    const doc = m.ouvinte('Sistema');
    doc(documento(false));
    doc(documento(false, true));
    doc(documento(false));
    expect(m.ler()).toEqual({
      leituras: { Produtos: 8, Sistema: 2 },
      pedidos: { Produtos: 1, Sistema: 1 },
      escritas: {},
    });
  });

  it('listener de consulta vazia custa 1 no 1º retrato', () => {
    const m = criarMedidorDeCusto();
    m.ouvinte('Promocoes')(consulta(false, 0));
    expect(m.ler().leituras).toEqual({ Promocoes: 1 });
  });

  it('escritas por coleção e zerar', () => {
    const m = criarMedidorDeCusto();
    m.escrita('Vendas');
    m.escrita('Estoques');
    m.escrita('Vendas');
    expect(m.ler().escritas).toEqual({ Vendas: 2, Estoques: 1 });
    m.zerar();
    expect(m.ler()).toEqual({ leituras: {}, pedidos: {}, escritas: {} });
  });

  it('fora do emulador, não mede nada', () => {
    expect(MEDINDO).toBe(false);
    expect(() => {
      medirOuvinte('Produtos')(consulta(false, 3));
      medirEscrita('Vendas');
    }).not.toThrow();
    expect('__crodilojaCusto' in globalThis).toBe(false);
  });
});
