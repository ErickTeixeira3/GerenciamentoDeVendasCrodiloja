// @vitest-environment jsdom
// A tela do PDV (F5-T03.b2; PDVVEN-21, PDVVEN-27, PDVVEN-30, PDVVEN-31; DoD-20): lê a sessão sozinha (dependências,
// layout e conta); o carrinho fica no painel lateral ou, no celular em pé, na folha aberta pela barra de baixo.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../../tests/suporte/axe';
import {
  depositoDeTeste,
  formasGravadas,
  origemDeTeste,
  pct,
  produtoDeTeste,
  regraDeTeste,
  storeCarregada,
} from '../../../../../tests/suporte/entidades';
import type { Produto } from '@modulos/catalogo/publico/dominio';
import type { Deposito } from '@modulos/estoque/publico/dominio';
import type { Origem } from '@modulos/origens/publico/dominio';
import type { ConfiguracaoDasFormas } from '@modulos/pagamentos/publico/dominio';
import type { RegraCadastrada } from '@modulos/precificacao/publico/dominio';
import { ACOES_DA_PLATAFORMA, montarAcoes, resolverPermissoes } from '@plataforma/acesso/acesso';
import { criarArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { sucesso } from '@plataforma/dominio/erros';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';
import { toast } from '@plataforma/ui/avisos/toast';
import { filaDeConfirmacao } from '@plataforma/ui/confirmacao/confirmar';
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import { ProvedorDoLayout } from '@plataforma/ui/layout/ProvedorDoLayout';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';
import { criarStoreDaSessao } from '@plataforma/ui/sessao/store';
import { criarCarrinhoDaSessao } from '../carrinho';
import type { DependenciasDoPdv } from './dependencias';
import { ProvedorDoPdv } from './ProvedorDoPdv';
import { TelaDoPdv } from './TelaDoPdv';
import type { RegistrarVenda } from './useFinalizarVenda';
import { REGISTROS } from '../../../../../tests/suporte/registros';

const CONTEXTO = { uid: 'u1', empresaId: 'e1', lojaId: 'l1' };
/** O vendedor da loja e a ação de vender (F12-T04: "Finalizar" pergunta "pode registrar a venda?"). */
const VENDEDOR = { admin: false, permissoes: resolverPermissoes(null, { l1: 'vendedor' }) };
const ACOES = montarAcoes(ACOES_DA_PLATAFORMA, { 'venda.registrar': { grupo: 'pdv.vender' } });
/** As coleções da sessão como entidades (F13-T05; D-97, B: os mesmos cenários). */
const PRODUTOS: readonly Produto[] = [produtoDeTeste({ id: 'p1', nome: 'Botton', precoCentavos: 1000 })];
const ORIGENS: readonly Origem[] = [origemDeTeste('o1', 'Feira', 'd1')];
const DEPOSITOS: readonly Deposito[] = [depositoDeTeste('d1', 'Estande', true)];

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
function renderizar({
  painelLateral = false,
  produtos = PRODUTOS,
  origens = ORIGENS,
  regras = [] as readonly RegraCadastrada[],
  formas = null as ConfiguracaoDasFormas | null,
  soLeitura = false,
} = {}) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: painelLateral && consulta.includes('min-width: 900px'),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  const carrinho = criarCarrinhoDaSessao(
    criarArmazenamentoDaSessao(criarArmazenamentoEmMemoria(), CONTEXTO),
    () => 'venda-1',
  );
  const dependencias: DependenciasDoPdv = {
    registros: REGISTROS,
    listas: {
      produtos: storeCarregada(produtos),
      categorias: storeCarregada([]),
      origens: storeCarregada(origens),
      depositos: storeCarregada(DEPOSITOS),
      regras: storeCarregada(regras),
      promocoes: storeCarregada([]),
      formas: storeCarregada(formas),
    },
    origemAtual: criarStoreDeColecao('o1'),
    carrinho,
    registrar,
  };
  const sessao = criarStoreDaSessao({ uid: 'u1', email: 'u1@teste.local' }, CONTEXTO, VENDEDOR, ACOES, undefined, {
    soLeitura,
  });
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
    // O id da venda é o do rascunho (F13-T05, AF-27).
    expect(registrar.mock.calls[0]?.[1]).toBe('venda-1');
    const modal = screen.getByRole('dialog', { name: 'Venda Registrada!' });
    expect(modal.textContent).toContain('PIX (1 itens)');
    expect(modal.textContent).toContain('R$ 10,00');
    fireEvent.click(screen.getByRole('button', { name: 'Nova Venda (Próximo Cliente)' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(painel.textContent).toContain('Carrinho vazio');
  });

  it('somente leitura (F12-T04): o carrinho funciona, mas "Finalizar" fica desligado e não grava', async () => {
    renderizar({ painelLateral: true, soLeitura: true });
    adicionarBotton();
    expect(screen.queryByTitle('Finalizar Venda')).toBeNull();
    const botao = screen.getByRole('button', { name: 'SOMENTE LEITURA' });
    expect(botao).toHaveProperty('disabled', true);
    await act(async () => fireEvent.click(botao));
    expect(registrar).not.toHaveBeenCalled();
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

  it('checkout@2 no PDV: soma manual ao automático, alterna interruptores e desliga/religa todos sem violações', async () => {
    const { container } = renderizar({
      painelLateral: true,
      regras: [regraDeTeste('o1', { descontoPadrao: pct(10) })],
      formas: formasGravadas({ pix: { desconto: { ativo: true, ajuste: pct(10) } } }),
    });
    adicionarBotton(); // R$ 10,00 -> regra 10% (-1,00 -> 9,00) -> pix 10% (-0,90 -> 8,10)
    const painel = screen.getByRole('complementary', { name: 'Venda Atual' });
    expect(painel.textContent).toContain('R$ 8,10');
    expect(screen.queryByRole('button', { name: /⚡/ })).toBeNull();
    expect(await violacoesGraves(container)).toEqual([]);

    // Desconto manual soma aos automáticos (M6 corrigido) e modo alterna entre R$ e %
    fireEvent.change(screen.getByLabelText('Valor do desconto manual'), { target: { value: '1.1' } });
    expect(painel.textContent).toContain('R$ 7,00');

    // Desligar o interruptor do Pix recalcula: R$ 10,00 -> regra -1,00 -> manual -1,10 = R$ 7,90
    fireEvent.click(screen.getByRole('switch', { name: 'Pix (10%)' }));
    expect(painel.textContent).toContain('R$ 7,90');

    // Desligar todos / Religar todos
    fireEvent.click(screen.getByRole('button', { name: 'Desligar todos' }));
    expect(painel.textContent).toContain('R$ 8,90');
    fireEvent.click(screen.getByRole('button', { name: 'Religar todos' }));
    expect(painel.textContent).toContain('R$ 7,00');

    // Alternar modo para % e zerar/digitar 10% sobre 8,10 = 0,81 -> total 7,29
    fireEvent.click(screen.getByRole('button', { name: 'R$' }));
    expect(screen.getByRole('button', { name: '%' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Valor do desconto manual'), { target: { value: '10' } });
    expect(painel.textContent).toContain('R$ 7,29');

    await act(async () => fireEvent.click(screen.getByTitle('Finalizar Venda')));
    expect(registrar.mock.calls[0]?.[0]).toMatchObject({
      versaoMotor: 'checkout@2',
      subtotalCentavos: 1000,
      descontoCentavos: 271,
      totalCentavos: 729,
      descontosDesligados: [],
    });
  });

  it('F7-T10: limita % a 100%, desconto ao subtotal, confirma venda R$ 0,00 e acentua Crédito/Débito', async () => {
    renderizar({ painelLateral: true });
    adicionarBotton(); // R$ 10,00
    const painel = screen.getByRole('complementary', { name: 'Venda Atual' });

    fireEvent.click(screen.getByRole('button', { name: 'R$' }));
    fireEvent.change(screen.getByLabelText('Valor do desconto manual'), { target: { value: '120' } });
    expect(avisos).toContain('O desconto percentual não pode ultrapassar 100%.');
    expect(painel.textContent).toContain('R$ 0,00');

    const pedir = vi.spyOn(filaDeConfirmacao, 'pedir').mockResolvedValueOnce(false);
    await act(async () => fireEvent.click(screen.getByTitle('Finalizar Venda')));
    expect(pedir).toHaveBeenCalledTimes(1);
    expect(registrar).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '%' }));
    fireEvent.change(screen.getByLabelText('Valor do desconto manual'), { target: { value: '25' } });
    expect(avisos).toContain('O desconto não pode ultrapassar o subtotal da venda.');
    expect(painel.textContent).toContain('R$ 0,00');

    pedir.mockResolvedValueOnce(true);
    fireEvent.click(screen.getByRole('button', { name: 'Crédito' }));
    await act(async () => fireEvent.click(screen.getByTitle('Finalizar Venda')));
    expect(registrar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog', { name: 'Venda Registrada!' }).textContent).toContain('CRÉDITO (1 itens)');
  });
});
