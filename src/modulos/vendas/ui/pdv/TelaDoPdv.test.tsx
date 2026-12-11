// @vitest-environment jsdom
// A tela do PDV (F5-T03.b2; PDVVEN-21, PDVVEN-27, PDVVEN-30, PDVVEN-31; DoD-20): lê a sessão sozinha (dependências,
// layout e conta); o carrinho fica no painel lateral ou, no celular em pé, na folha aberta pela barra de baixo.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../../tests/suporte/axe';
import { ACOES_DA_PLATAFORMA, montarAcoes } from '@plataforma/acesso/acesso';
import { criarArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { ATOR_SEM_ACESSO } from '@plataforma/aplicacao/participacoes';
import { sucesso } from '@plataforma/dominio/erros';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';
import { toast } from '@plataforma/ui/avisos/toast';
import { criarStoreDeColecao, type ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { ProvedorDoLayout } from '@plataforma/ui/layout/ProvedorDoLayout';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';
import { criarStoreDaSessao } from '@plataforma/ui/sessao/store';
import { criarCarrinhoDaSessao } from '../carrinho';
import type { DependenciasDoPdv } from './dependencias';
import { ProvedorDoPdv } from './ProvedorDoPdv';
import { TelaDoPdv } from './TelaDoPdv';
import type { RegistrarVenda } from './useFinalizarVenda';

const CONTEXTO = { uid: 'u1', empresaId: 'e1', lojaId: 'l1' };
const lista = (itens: ListaDeTelaV1) => criarStoreDeColecao<ListaDeTelaV1>(itens);
const PRODUTOS: ListaDeTelaV1 = [{ id: 'p1', nome: 'Botton', categoriaId: '', preco: 10 }];
const ORIGENS: ListaDeTelaV1 = [{ id: 'o1', nome: 'Feira', depositoId: 'd1' }];
const DEPOSITOS: ListaDeTelaV1 = [{ id: 'd1', nome: 'Estande', padrao: true }];

let registrar: ReturnType<typeof vi.fn<RegistrarVenda>>;
let irParaSecao: ReturnType<typeof vi.fn<(secao: string) => void>>;
let avisos: string[];

beforeEach(() => {
  registrar = vi.fn<RegistrarVenda>(async () => sucesso({ id: 'v1', noServidor: Promise.resolve(sucesso(undefined)) }));
  irParaSecao = vi.fn<(secao: string) => void>();
  avisos = [];
  vi.spyOn(toast, 'success').mockImplementation(() => undefined);
  vi.spyOn(toast, 'warning').mockImplementation((m) => void avisos.push(m));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Com `painelLateral`, a consulta de mídia do painel responde que sim (tablet deitado). */
function renderizar({ painelLateral = false, produtos = PRODUTOS, origens = ORIGENS } = {}) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: painelLateral && consulta.includes('min-width: 900px'),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  const carrinho = criarCarrinhoDaSessao(criarArmazenamentoDaSessao(criarArmazenamentoEmMemoria(), CONTEXTO));
  const dependencias: DependenciasDoPdv = {
    listas: {
      produtos: lista(produtos),
      categorias: lista([]),
      origens: lista(origens),
      depositos: lista(DEPOSITOS),
      regras: lista([]),
      promocoes: lista([]),
      vendas: lista([]),
      formas: criarStoreDeColecao<Readonly<Record<string, unknown>>>({}),
    },
    origemAtual: criarStoreDeColecao('o1'),
    carrinho,
    registrar,
  };
  const sessao = criarStoreDaSessao(
    { uid: 'u1', email: 'u1@teste.local' },
    CONTEXTO,
    ATOR_SEM_ACESSO,
    montarAcoes(ACOES_DA_PLATAFORMA),
  );
  const layout = { cabecalhoOculto: false, definirCabecalhoOculto: () => undefined, irParaSecao };
  const resultado = render(
    <ProvedorDaSessao store={sessao}>
      <ProvedorDoLayout valor={layout}>
        <ProvedorDoPdv valor={dependencias}>
          <TelaDoPdv />
        </ProvedorDoPdv>
      </ProvedorDoLayout>
    </ProvedorDaSessao>,
  );
  return { ...resultado, carrinho };
}

const adicionarBotton = () => fireEvent.click(screen.getByRole('button', { name: 'Adicionar 1 unidade de "Botton"' }));

describe('TelaDoPdv', () => {
  it('tablet deitado: o carrinho no painel lateral, sem barra; finalizar grava e mostra a venda registrada', async () => {
    const { container } = renderizar({ painelLateral: true });
    const painel = screen.getByRole('complementary', { name: 'Venda Atual' });
    adicionarBotton();
    expect(screen.queryByText('Toque para fechar a venda')).toBeNull();
    expect(painel.textContent).toContain('Estande');
    expect(await violacoesGraves(container)).toEqual([]);

    await act(async () => fireEvent.click(screen.getByTitle('Finalizar Venda')));
    expect(registrar).toHaveBeenCalledTimes(1);
    expect(registrar.mock.calls[0]?.[0]).toMatchObject({
      origemId: 'o1',
      depositoId: 'd1',
      depositoNome: 'Estande',
      formaPagamento: 'pix',
      criadoPor: 'u1@teste.local',
    });
    const modal = screen.getByRole('dialog', { name: 'Venda Registrada!' });
    expect(modal.textContent).toContain('PIX (1 itens)');
    expect(modal.textContent).toContain('R$ 10,00');
    fireEvent.click(screen.getByRole('button', { name: 'Nova Venda (Próximo Cliente)' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(painel.textContent).toContain('Carrinho vazio');
  });

  it('celular em pé: a barra aparece com itens e abre a folha com o carrinho; a venda fecha a folha', async () => {
    renderizar();
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.queryByText('Toque para fechar a venda')).toBeNull();
    adicionarBotton();
    adicionarBotton();
    const barra = screen.getByRole('button', { name: /Toque para fechar a venda/ });
    expect(barra.textContent).toBe('2Toque para fechar a vendaR$ 20,00Pagar');
    fireEvent.click(barra);
    const folha = screen.getByRole('dialog', { name: 'Venda Atual' });
    expect(folha.textContent).toContain('R$ 10,00 cada');
    await act(async () => fireEvent.click(screen.getByTitle('Finalizar Venda')));
    expect(screen.queryByRole('dialog', { name: 'Venda Atual' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Venda Registrada!' })).toBeTruthy();
  });

  it('sem nenhuma origem: aviso e nada gravado (PDVVEN-21)', async () => {
    renderizar({ painelLateral: true, origens: [] });
    adicionarBotton();
    await act(async () => fireEvent.click(screen.getByTitle('Finalizar Venda')));
    expect(avisos).toEqual(['Por favor, crie ou selecione uma origem no topo antes de registrar a venda!']);
    expect(registrar).not.toHaveBeenCalled();
  });

  it('sem produtos, o convite leva à seção de produtos', () => {
    renderizar({ produtos: [] });
    fireEvent.click(screen.getByRole('button', { name: /Ir para Cadastro de Produtos/ }));
    expect(irParaSecao).toHaveBeenCalledWith('produtos');
  });

  it('sem o ProvedorDoPdv, é erro de montagem', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<TelaDoPdv />)).toThrow('A tela do PDV precisa do ProvedorDoPdv.');
  });
});
