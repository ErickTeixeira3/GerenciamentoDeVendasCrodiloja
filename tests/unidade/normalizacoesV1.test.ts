// Diferencial (F3-T02): os mappers v1 entregam às telas antigas exatamente o que os `subscribe*` de hoje entregam
// (cópias literais em tests/referencia/v1/normalizacoes.js), para os formatos legados e os casos de borda.
import { describe, expect, it } from 'vitest';

import * as ref from '../referencia/v1/normalizacoes.js';
import { classificacaoParaTelaV1, produtoParaTelaV1 } from '@modulos/catalogo/publico/infra';
import { compararDepositosV1, depositoParaTelaV1 } from '@modulos/estoque/publico/infra';
import { origemParaTelaV1 } from '@modulos/origens/publico/infra';
import { compararPromocoesV1 } from '@modulos/promocoes/publico/infra';
import { compararNomeV1, listaComExcluidosV1 } from '@plataforma/infra/v1';

type Doc = Record<string, unknown>;
const snap = (id: string, dados: Doc) => ({ id, data: () => dados });

const DOCUMENTOS: Doc[] = [
  {},
  { nome: 'Brinco', preco: 12.5, estoque: 3, categoria: 'c1', colecao: 'k1', fotoUrl: 'data:x' },
  { Nome: 'Antigo', preco: '7,5', precoCusto: '2', estoque: '4', ativo: false, foto: 'f.png' },
  { nome: '', Nome: '', preco: null, estoque: null, categoria: { id: 'c2' }, Colecao: { id: 'k2' }, imagemUrl: 'i' },
  { nome: 0, preco: 'abc', estoque: 'x', colecaoRef: 'k3', categoria: { semId: 1 }, imagem: 'm', excluido: true },
  { nome: 'Com depósito', estoquePorDeposito: { d1: 2 }, descricao: 'desc', padrao: 1, depositoId: 'd1' },
  { nome: 'Mapa estranho', estoquePorDeposito: 5, padrao: 0, depositoId: '', colecao: { id: 7 } },
];

describe('normalizações v1 das telas antigas', () => {
  it.each(DOCUMENTOS.map((d, i) => [i, d] as const))('documento %i', (_i, dados) => {
    expect(produtoParaTelaV1('p', dados)).toEqual(ref.produto(snap('p', dados)));
    expect(classificacaoParaTelaV1('c', dados)).toEqual(ref.categoria(snap('c', dados)));
    expect(depositoParaTelaV1('d', dados)).toEqual(ref.deposito(snap('d', dados)));
    expect(origemParaTelaV1('o', dados)).toEqual(ref.evento(snap('o', dados)));
  });

  it('ordenações e lista com excluídos', () => {
    const lista: Doc[] = [
      { nome: 'b', padrao: false, ativo: true },
      { nome: 'Á', padrao: true, ativo: false },
      { nome: 'a', excluido: true },
      { nome: '' },
      {},
    ];
    const ordenar = (f: (a: Doc, b: Doc) => number) => [...lista].sort(f);
    expect(ordenar(compararNomeV1)).toEqual(ordenar(ref.ordemPorNome));
    expect(ordenar(compararDepositosV1)).toEqual(ordenar(ref.ordemDosDepositos));
    expect(ordenar(compararPromocoesV1)).toEqual(ordenar(ref.ordemDasPromocoes));
    const nova = listaComExcluidosV1(lista);
    const antiga = ref.attachDeletedMetadata(lista);
    expect(nova).toEqual(antiga);
    expect((nova as unknown as { allWithDeleted: Doc[] }).allWithDeleted).toBe(lista);
    expect(Object.keys(nova)).toEqual(Object.keys(antiga));
  });
});
