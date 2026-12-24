// @vitest-environment jsdom
// As listas do catálogo que as telas mostram, calculadas das entidades da sessão (F13-T06; D-97, B). Os casos vieram de
// `src/app/listasDaTelaV1.test.ts`, que saiu com as listas no formato de hoje: as categorias e coleções só as não
// excluídas, por nome; os produtos esperam os saldos e levam o estoque de cada depósito, pelas variantes, e o total.
// Os valores ficam em centavos (as telas os mostram em reais, D-81); as origens, em `origensEmOrdem`
// (`src/modulos/origens/dominio/origem.test.ts`).
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { centavos } from '@plataforma/dominio/dinheiro';
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { Produto, SaldosDoCatalogo } from '../../dominio/entidades';
import { classificacoesEmOrdem, produtosEmOrdem, useProdutosDaTela } from './produtoDaTela';

const produto = (id: string, nome: string, extra: Partial<Produto> = {}): Produto => ({
  id,
  nome,
  precoCentavos: centavos(1250),
  categoriaId: 'c1',
  colecaoId: null,
  ativo: true,
  excluido: false,
  fotoUrl: null,
  temFoto: false,
  versao: 1,
  varianteIds: [id],
  custoCentavos: null,
  ...extra,
});

describe('as listas do catálogo nas telas (F13-T06)', () => {
  it('categorias e coleções: só as não excluídas, por nome (pt-BR, sem acento)', () => {
    expect(
      classificacoesEmOrdem([
        { id: 'c2', nome: 'blusas', excluido: false },
        { id: 'c1', nome: 'Acessórios', excluido: false },
        { id: 'c3', nome: 'Antiga', excluido: true },
      ]),
    ).toEqual([
      { id: 'c1', nome: 'Acessórios', excluido: false },
      { id: 'c2', nome: 'blusas', excluido: false },
    ]);
    expect(classificacoesEmOrdem([])).toEqual([]);
  });

  it('produtos: o estoque de cada depósito pelas variantes e o total; sem os excluídos, por nome', () => {
    const produtos = [
      produto('p2', 'Pin', { custoCentavos: centavos(400), fotoUrl: 'data:x', temFoto: true, versao: 3 }),
      produto('p1', 'Botton', { categoriaId: null, varianteIds: ['p1-a', 'p1-b'] }),
      produto('p3', 'Velho', { excluido: true, versao: null }),
    ];
    const [botton, pin, ...resto] = produtosEmOrdem(produtos, {
      d1: { 'p1-a': 2, 'p1-b': 3, p2: 7 },
      d2: { 'p1-b': 1 },
      d3: {},
    });
    expect(resto).toEqual([]);
    expect(botton).toEqual({ ...produtos[1], estoque: 6, estoquePorDeposito: { d1: 5, d2: 1 } });
    expect(pin).toMatchObject({ custoCentavos: 400, fotoUrl: 'data:x', temFoto: true, estoque: 7, versao: 3 });
    expect(produtosEmOrdem(produtos, { d1: { p2: 1 } })[1]).toMatchObject({
      estoque: 1,
      estoquePorDeposito: { d1: 1 },
    });
  });

  it('a tela espera os produtos e os saldos: antes, a lista vazia (o estoque não aparece como zero)', () => {
    const produtos = criarStoreDeColecao<readonly Produto[]>([]);
    const saldos = criarStoreDeColecao<SaldosDoCatalogo>({});
    const { result } = renderHook(() => useProdutosDaTela(produtos, saldos));
    act(() => produtos.receber([produto('p1', 'Botton')]));
    expect(result.current).toEqual([]);
    act(() => saldos.receber({ d1: { p1: 3 } }));
    expect(result.current).toMatchObject([{ id: 'p1', estoque: 3, estoquePorDeposito: { d1: 3 } }]);
  });
});
