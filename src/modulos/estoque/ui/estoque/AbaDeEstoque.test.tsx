// @vitest-environment jsdom
// A aba Estoque (F5-T05.c; EST-*; M16): os indicadores do depósito escolhido, o ajuste de +1 pelo caso de uso e a
// edição da quantidade presa ao depósito em que começou (M16: antes, trocar de depósito com a edição aberta gravava
// o número digitado no outro depósito).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../../tests/suporte/axe';
import { erroApp, sucesso } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import type { StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ClassificacaoDoCatalogo, Produto } from '@modulos/catalogo/publico/dominio';
import { depositoDeTeste, produtoDeTeste, storeCarregada } from '../../../../../tests/suporte/entidades';
import { LugarDaAcao, ProvedorDasAbas } from '@plataforma/ui/layout/ProvedorDasAbas';
import type { Deposito } from '../../dominio/deposito';
import type { AcoesDoEstoque, OrigemDoEstoque } from '../dependencias';
import { ProvedorDoEstoque } from '../ProvedorDoEstoque';
import AbaDeEstoque from './AbaDeEstoque';

function selecao(inicial: string): StoreDeSelecao {
  const s = criarStoreDeColecao(inicial);
  s.receber(inicial);
  return Object.assign(s, { escolher: (id: string) => s.receber(id) });
}

const PRODUTOS: readonly Produto[] = [
  produtoDeTeste({ id: 'p1', nome: 'Botton', precoCentavos: 1000 }),
  produtoDeTeste({ id: 'p2', nome: 'Zíper', precoCentavos: 300, ativo: false }),
];
const SALDOS = { d1: { p1: 5 }, d2: { p1: 2 } };
const DEPOSITOS: readonly Deposito[] = [depositoDeTeste('d1', 'Loja', true), depositoDeTeste('d2', 'Van')];

let acoes: AcoesDoEstoque;
let deposito: StoreDeSelecao;

beforeEach(() => {
  const ok = <K extends Exclude<keyof AcoesDoEstoque, 'listarMovimentos'>>() =>
    vi.fn<NonNullable<AcoesDoEstoque[K]>>(async () => sucesso(undefined));
  acoes = {
    definir: ok<'definir'>(),
    ajustar: ok<'ajustar'>(),
    repor: ok<'repor'>(),
    transferir: ok<'transferir'>(),
    listarMovimentos: vi.fn<NonNullable<AcoesDoEstoque['listarMovimentos']>>(async () => [
      {
        id: 'm1',
        produtoId: 'p1',
        varianteId: 'p1',
        depositoId: 'd1',
        delta: 5,
        tipo: 'REPOSICAO',
        motivo: 'Carga inicial',
        uid: 'u1',
        em: new Date('2026-12-16T10:00:00Z'),
      },
    ]),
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
    produtos: storeCarregada(PRODUTOS),
    saldos: storeCarregada(SALDOS),
    categorias: storeCarregada<readonly ClassificacaoDoCatalogo[]>([]),
    colecoes: storeCarregada<readonly ClassificacaoDoCatalogo[]>([]),
    depositos: storeCarregada(DEPOSITOS),
    origens: storeCarregada<readonly OrigemDoEstoque[]>([]),
  };
  const r = render(
    <ProvedorDasAbas valor={{ abas: [], ativa: 'estoque', irPara: () => undefined }}>
      <ProvedorDoEstoque valor={{ listas, depositoSelecionado: deposito, acoes }}>
        <LugarDaAcao />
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

  it('F7-T07: transfere entre depósitos, lista movimentos e pede confirmação ao excluir depósito com saldo', async () => {
    await montar();
    fireEvent.click(screen.getByRole('button', { name: /Transferir/ }));
    fireEvent.change(screen.getByLabelText('Botton'), { target: { value: '2' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Transferir (2 un)' }));
    });
    expect(acoes.transferir).toHaveBeenCalledWith({
      origemId: 'd1',
      destinoId: 'd2',
      itens: [{ produtoId: 'p1', quantidade: 2 }],
      motivo: '',
    });

    await act(async () => {
      fireEvent.click(screen.getAllByTitle('Histórico de movimentos')[0]!);
    });
    expect(await screen.findByText('Reposição')).toBeTruthy();
    expect(screen.getByText('+5')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Fechar' })[0]!);

    // F14-T05 (AF-51): a consulta que falha mostra o motivo, e não a lista vazia.
    vi.mocked(acoes.listarMovimentos!).mockRejectedValueOnce(erroApp('rede.indisponivel'));
    await act(async () => {
      fireEvent.click(screen.getAllByTitle('Histórico de movimentos')[0]!);
    });
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Não foi possível carregar os movimentos: Falha de conexão. Verifique sua internet.',
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Fechar' })[0]!);

    fireEvent.click(screen.getByRole('button', { name: /Gerenciar Depósitos/ }));
    expect(screen.getAllByText('Nenhuma').length).toBeGreaterThan(0);

    const warnings: string[] = [];
    vi.spyOn(toast, 'warning').mockImplementation((m) => void warnings.push(m));
    fireEvent.change(screen.getByLabelText('Nome do Depósito *'), { target: { value: ' loja ' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Cadastrar Depósito/ }));
    });
    expect(warnings).toContain('Já existe um depósito chamado "loja".');
    expect(acoes.criarDeposito).toHaveBeenCalledWith(expect.objectContaining({ nome: 'loja' }));

    fireEvent.click(screen.getAllByTitle('Excluir depósito')[0]!);
    expect(screen.getByText('Loja tem 5 unidade(s) em estoque.')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Transferir unidades e excluir' }));
    });
    expect(acoes.excluirDeposito).toHaveBeenCalledWith('d1', { transferirParaId: 'd2' });
  });
});
