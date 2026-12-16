// @vitest-environment jsdom
// O histórico de vendas (F5-T04.a; VENHIS-*; M1, M4): filtros, indicadores, o cartão (com o total sem a regra da
// origem riscado), a edição e o cancelamento travado durante a gravação.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../../tests/suporte/axe';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { ConfirmDialog } from '@plataforma/ui/componentes/ConfirmDialog';
import { criarStoreDeColecao, type ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { CancelarVenda, DependenciasDoHistorico } from './dependencias';
import type { EditarVenda } from './editar/useEditarVenda';
import { ProvedorDoHistorico } from './ProvedorDoHistorico';
import { TelaDoHistorico } from './TelaDoHistorico';

const lista = (itens: ListaDeTelaV1) => criarStoreDeColecao<ListaDeTelaV1>(itens);
const AGORA = new Date(2026, 11, 11, 15, 0);
const instante = (d: Date) => ({ seconds: Math.floor(d.getTime() / 1000), nanoseconds: 0 });

const PRODUTOS: ListaDeTelaV1 = [
  { id: 'p1', nome: 'Botton', preco: 99, categoriaId: 'c_mudou', colecaoId: 'k_mudou' },
  { id: 'p2', nome: 'Adesivo', preco: 3, categoriaId: '' },
];
const VENDAS: ListaDeTelaV1 = [
  {
    id: 'v1',
    origemId: 'o1',
    origemNome: 'Feira',
    formaPagamento: 'pix',
    criadoEm: instante(new Date(2026, 11, 11, 10, 30)),
    valorTotal: 16,
    desconto: 0,
    itens: [
      {
        produtoId: 'p1',
        nome: 'Botton',
        quantidade: 2,
        precoUnitario: 8,
        precoOriginal: 10,
        precoCusto: 4,
        subtotal: 16,
        categoriaId: 'c1',
        categoriaNome: 'Bottons',
        colecaoId: 'k1',
        colecaoNome: 'Aurora',
        origemPreco: 'REGRA_ORIGEM_PRODUTO',
      },
    ],
  },
  {
    id: 'v2',
    origemId: 'o2',
    eventoId: 'o2',
    origemNome: 'Loja',
    formaPagamento: 'credito',
    taxaPagamento: 1,
    criadoEm: instante(new Date(2026, 11, 10, 9, 0)),
    valorTotal: 5,
    desconto: 1,
    itens: [{ produtoId: 'p2', nome: 'Adesivo', quantidade: 2, precoUnitario: 3, precoCusto: 1, subtotal: 6 }],
  },
];

let cancelar: ReturnType<typeof vi.fn<CancelarVenda>>;
let editar: ReturnType<typeof vi.fn<EditarVenda>>;
let sucessos: string[];
let erros: string[];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(AGORA);
  cancelar = vi.fn<CancelarVenda>(async () => sucesso(undefined));
  editar = vi.fn<EditarVenda>(async () => sucesso(undefined));
  sucessos = [];
  erros = [];
  vi.spyOn(toast, 'success').mockImplementation((m) => void sucessos.push(m));
  vi.spyOn(toast, 'error').mockImplementation((m) => void erros.push(m));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function abrir(vendas: ListaDeTelaV1 = VENDAS, origemAtual = '', veCusto = true) {
  const valor: DependenciasDoHistorico = {
    listas: {
      vendas: lista(vendas),
      origens: lista([
        { id: 'o2', nome: 'Loja' },
        { id: 'o1', nome: 'Feira' },
      ]),
      produtos: lista(PRODUTOS),
      categorias: lista([{ id: 'c1', nome: 'Bottons' }]),
      colecoes: lista([{ id: 'k1', nome: 'Aurora' }]),
      regras: lista([]),
    },
    origemAtual: criarStoreDeColecao(origemAtual),
    editar,
    cancelar,
    veCusto,
  };
  return render(
    <ProvedorDoHistorico valor={valor}>
      <TelaDoHistorico />
      <ConfirmDialog />
    </ProvedorDoHistorico>,
  );
}
const cartao = (texto: string) => screen.getByText(texto).closest('div[class*="cartao"]') as HTMLElement;

describe('TelaDoHistorico', () => {
  it('lista as vendas com os indicadores de hoje e sem violações graves', async () => {
    abrir();
    expect(screen.getByRole('heading', { name: 'Histórico de Vendas' })).toBeTruthy();
    // Faturamento 21, sem a regra 25 (o Botton a 10 em vez de 8); ticket 10,50; lucro 21 − 8 − 2 − 1 = 10.
    expect(screen.getByText('R$ 21,00')).toBeTruthy();
    expect(screen.getByText('(25,00)')).toBeTruthy();
    expect(screen.getByText('R$ 10,50')).toBeTruthy();
    expect(screen.getByText('2 pedidos')).toBeTruthy();
    expect(screen.getByText('4 un.')).toBeTruthy();
    expect(screen.getByText('R$ 10,00')).toBeTruthy();
    const feira = cartao('• Feira');
    expect(within(feira).getAllByText('R$ 20,00')).toHaveLength(2); // sem a regra, riscados: o total e o item
    expect(within(feira).getByText('Bottons')).toBeTruthy();
    expect(within(feira).getByText('Aurora')).toBeTruthy();
    const loja = cartao('• Loja');
    expect(within(loja).getByText('CRÉDITO')).toBeTruthy();
    expect(within(loja).getByText('Taxa: R$ 1,00')).toBeTruthy();
    expect(within(loja).getByText('Taxa (CRÉDITO)')).toBeTruthy();
    expect(within(loja).getByText('- R$ 1,00', { selector: 'div[class*="desconto"] span' })).toBeTruthy();
    vi.useRealTimers();
    expect(await violacoesGraves()).toEqual([]);
  });

  it('o filtro começa na origem do topo; "Limpar filtros" volta a todas', () => {
    abrir(VENDAS, 'o2');
    expect((screen.getByLabelText('Origem') as HTMLSelectElement).value).toBe('o2');
    expect(screen.getByText('1 pedido')).toBeTruthy();
    expect(screen.queryByText('• Feira')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(screen.getByText('2 pedidos')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).toBeNull();
  });

  it('sem vendas e sem vendas no filtro, os avisos de hoje', () => {
    abrir([]);
    expect(screen.getByText('Nenhuma venda registrada ainda')).toBeTruthy();
    cleanup();
    abrir(VENDAS);
    fireEvent.change(screen.getByLabelText('Início do período'), { target: { value: '2027-01-01' } });
    expect(screen.getByText('Nenhuma venda encontrada com os filtros selecionados')).toBeTruthy();
  });

  it('o período padrão acompanha o dia com a tela aberta; uma data escolhida fica (VENHIS-02, R-0117)', () => {
    const amanha: ListaDeTelaV1 = [
      ...VENDAS,
      { ...VENDAS[1]!, id: 'v3', origemNome: 'Bazar', criadoEm: instante(new Date(2026, 11, 12, 10, 0)) },
    ];
    abrir(amanha);
    expect(screen.queryByText('• Bazar')).toBeNull();
    expect((screen.getByLabelText('Fim do período') as HTMLInputElement).value).toBe('2026-12-11');
    vi.setSystemTime(new Date(2026, 11, 12, 11, 0));
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect((screen.getByLabelText('Fim do período') as HTMLInputElement).value).toBe('2026-12-12');
    expect((screen.getByLabelText('Início do período') as HTMLInputElement).value).toBe('2026-09-13');
    expect(screen.getByText('• Bazar')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Fim do período'), { target: { value: '2026-12-11' } });
    vi.setSystemTime(new Date(2026, 11, 13, 9, 0));
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect((screen.getByLabelText('Fim do período') as HTMLInputElement).value).toBe('2026-12-11');
    expect((screen.getByLabelText('Início do período') as HTMLInputElement).value).toBe('2026-09-13');
    expect(screen.queryByText('• Bazar')).toBeNull();
  });

  it('[M1] cancelar pede confirmação e trava o botão da venda até o fim', async () => {
    let concluir: (r: Result<void>) => void = () => undefined;
    cancelar.mockImplementation(() => new Promise((resolver) => (concluir = resolver)));
    abrir();
    const botao = within(cartao('• Feira')).getByTitle('Cancelar venda e estornar estoque');
    fireEvent.click(botao);
    expect(await screen.findByText(/cancelar esta venda de R\$ 16,00\? O estoque de 2 unidade/)).toBeTruthy();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Sim, cancelar e estornar' })));
    expect(cancelar).toHaveBeenCalledWith('v1');
    expect(botao).toHaveProperty('disabled', true);
    await act(async () => concluir(sucesso(undefined)));
    expect(botao).toHaveProperty('disabled', false);
    expect(sucessos).toEqual(['Venda cancelada e estoque estornado com sucesso!']);
  });

  it('a recusa do cancelamento vira o aviso de erro', async () => {
    cancelar.mockResolvedValue(falha(erroApp('vendas.jaCancelada')));
    abrir();
    fireEvent.click(within(cartao('• Loja')).getByTitle('Cancelar venda e estornar estoque'));
    await act(async () => fireEvent.click(await screen.findByRole('button', { name: 'Sim, cancelar e estornar' })));
    expect(erros).toHaveLength(1);
    expect(erros[0]).toMatch(/^Erro ao cancelar venda: /);
  });

  it('"Editar" abre a edição da venda', async () => {
    abrir();
    fireEvent.click(within(cartao('• Loja')).getByTitle('Editar venda'));
    const dialogo = screen.getByRole('dialog', { name: 'Editar Venda' });
    expect((within(dialogo).getByLabelText('Origem / Feira:') as HTMLSelectElement).value).toBe('o2');
    await act(async () => fireEvent.click(within(dialogo).getByRole('button', { name: 'Salvar Alterações' })));
    expect(editar).toHaveBeenCalledWith('v2', expect.objectContaining({ origemId: 'o2' }));
  });
  it('D-29, D-30, D-13 e M11: omite lucro sem custo.ver, desconta comissão, soma só itens do filtro e não risca regra mais cara', () => {
    const semCusto = abrir(VENDAS, '', false);
    expect(screen.queryByText('LUCRO BRUTO ESTIMADO')).toBeNull();
    semCusto.unmount();

    const vendaMista: ListaDeTelaV1 = [
      {
        id: 'v-mista',
        origemId: 'o1',
        origemNome: 'Feira',
        formaPagamento: 'pix',
        criadoEm: instante(new Date(2026, 11, 11, 10, 30)),
        subtotalCentavos: 3500,
        descontoCentavos: 0,
        totalCentavos: 3500,
        valorTotal: 35,
        taxaCentavos: 0,
        comissaoCentavos: 350,
        itens: [
          {
            produtoId: 'p1',
            nome: 'Botton',
            quantidade: 2,
            categoriaId: 'c1',
            categoriaNome: 'Bottons',
            precoTabelaCentavos: 1000,
            precoUnitarioCentavos: 1200,
            precoOriginal: 10,
            precoUnitario: 12,
            subtotal: 24,
            subtotalCentavos: 2400,
            descontoAlocadoCentavos: 0,
            totalCentavos: 2400,
            custoUnitarioCentavos: 400,
          },
          {
            produtoId: 'p2',
            nome: 'Adesivo',
            quantidade: 1,
            categoriaId: 'c2',
            categoriaNome: 'Adesivos',
            precoTabelaCentavos: 1100,
            precoUnitarioCentavos: 1100,
            precoOriginal: 11,
            precoUnitario: 11,
            subtotal: 11,
            subtotalCentavos: 1100,
            descontoAlocadoCentavos: 0,
            totalCentavos: 1100,
            custoUnitarioCentavos: 100,
          },
        ],
      },
    ];
    abrir(vendaMista);
    // Regra cobrou mais caro (12 em vez de 10): preço de tabela (R$ 20,00 / R$ 31,00) não é riscado.
    expect(screen.queryByText('R$ 20,00')).toBeNull();
    // Sem filtro: lucro = 35 − 9 (custo) − 3,50 (comissão D-30) = 22,50
    expect(screen.getByText('R$ 22,50')).toBeTruthy();

    // Filtra categoria Bottons: soma só Botton (2 un., R$ 24,00, lucro = 24 − 8 − 2,40 = R$ 13,60).
    fireEvent.click(screen.getByText('Todas as categorias'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Bottons' }));
    expect(screen.getByText('2 un.')).toBeTruthy();
    expect(screen.getByText('R$ 13,60')).toBeTruthy();
  });
});
