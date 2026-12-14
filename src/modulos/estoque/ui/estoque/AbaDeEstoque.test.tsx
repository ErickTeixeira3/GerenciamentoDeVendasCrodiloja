// @vitest-environment jsdom
// A aba Estoque (F5-T05.c; EST-*; M16): os indicadores do depósito escolhido, o ajuste de +1 pelo caso de uso e a
// edição da quantidade presa ao depósito em que começou (M16: antes, trocar de depósito com a edição aberta gravava
// o número digitado no outro depósito).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../../tests/suporte/axe';
import { sucesso } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import type { StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import { criarStoreDeColecao, type ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { ProvedorDasAbas } from '@plataforma/ui/layout/ProvedorDasAbas';
import type { AcoesDoEstoque } from '../dependencias';
import { ProvedorDoEstoque } from '../ProvedorDoEstoque';
import AbaDeEstoque from './AbaDeEstoque';

const lista = (itens: ListaDeTelaV1) => {
  const s = criarStoreDeColecao<ListaDeTelaV1>([]);
  s.receber(itens);
  return s;
};
function selecao(inicial: string): StoreDeSelecao {
  const s = criarStoreDeColecao(inicial);
  s.receber(inicial);
  return Object.assign(s, { escolher: (id: string) => s.receber(id) });
}

const PRODUTOS: ListaDeTelaV1 = [
  { id: 'p1', nome: 'Botton', preco: 10, estoque: 7, estoquePorDeposito: { d1: 5, d2: 2 }, categoriaId: '' },
  { id: 'p2', nome: 'Zíper', preco: 3, estoque: 0, estoquePorDeposito: {}, categoriaId: '', ativo: false },
];
const DEPOSITOS: ListaDeTelaV1 = [
  { id: 'd1', nome: 'Loja', padrao: true },
  { id: 'd2', nome: 'Van', padrao: false },
];

let acoes: AcoesDoEstoque;
let deposito: StoreDeSelecao;

beforeEach(() => {
  const ok = <K extends keyof AcoesDoEstoque>() => vi.fn<AcoesDoEstoque[K]>(async () => sucesso(undefined));
  acoes = {
    definir: ok<'definir'>(),
    ajustar: ok<'ajustar'>(),
    repor: ok<'repor'>(),
    definirDepositoPadrao: ok<'definirDepositoPadrao'>(),
    criarDeposito: ok<'criarDeposito'>(),
    atualizarDeposito: ok<'atualizarDeposito'>(),
    excluirDeposito: ok<'excluirDeposito'>(),
    vincularOrigem: ok<'vincularOrigem'>(),
  };
  deposito = selecao('d1');
  vi.spyOn(toast, 'success').mockImplementation(() => undefined);
  vi.spyOn(toast, 'error').mockImplementation(() => undefined);
  vi.spyOn(toast, 'warning').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function montar() {
  const listas = {
    produtos: lista(PRODUTOS),
    categorias: lista([]),
    colecoes: lista([]),
    depositos: lista(DEPOSITOS),
    origens: lista([]),
  };
  const r = render(
    <ProvedorDasAbas valor={{ abas: [], ativa: 'estoque', irPara: () => undefined }}>
      <ProvedorDoEstoque valor={{ listas, depositoSelecionado: deposito, acoes }}>
        <AbaDeEstoque />
      </ProvedorDoEstoque>
    </ProvedorDasAbas>,
  );
  await act(async () => undefined);
  return r;
}

describe('aba Estoque', () => {
  it('mostra o estoque do depósito escolhido e ajusta +1 pelo caso de uso, sem violações graves', async () => {
    const { container } = await montar();
    expect(screen.getByText('TOTAL EM ESTOQUE')).toBeTruthy();
    expect(screen.getByText('Botton')).toBeTruthy();
    fireEvent.click(screen.getAllByTitle('Aumentar 1 unidade')[0]!);
    await act(async () => undefined);
    expect(acoes.ajustar).toHaveBeenCalledWith(
      expect.objectContaining({ produtoId: 'p1', delta: 1, depositoId: 'd1' }),
    );
    expect(await violacoesGraves(container)).toEqual([]);
  });

  it('M16: a edição aberta num depósito não segue para o outro', async () => {
    await montar();
    fireEvent.click(screen.getAllByTitle('Definir quantidade exata (X)')[0]!);
    expect(screen.getByTitle('Salvar quantidade')).toBeTruthy();
    act(() => deposito.escolher('d2'));
    expect(screen.queryByTitle('Salvar quantidade')).toBeNull();
    act(() => deposito.escolher('d1'));
    fireEvent.change(screen.getByLabelText('Quantidade de Botton'), { target: { value: '9' } });
    fireEvent.click(screen.getByTitle('Salvar quantidade'));
    await act(async () => undefined);
    expect(acoes.definir).toHaveBeenCalledWith(expect.objectContaining({ produtoId: 'p1', novo: 9, depositoId: 'd1' }));
  });
});
