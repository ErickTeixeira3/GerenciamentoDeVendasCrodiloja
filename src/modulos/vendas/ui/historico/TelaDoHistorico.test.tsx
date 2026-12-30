// @vitest-environment jsdom
// O histórico de vendas (F5-T04.a; VENHIS-*; M1, M4): filtros, indicadores, o cartão (com o total sem a regra da
// origem riscado), a edição e o cancelamento travado durante a gravação. Desde a F13-T06 (AF-25), as vendas são
// `VendaListada` (a venda v2 gravada, em centavos) e as coleções são entidades; os cenários e os números são os de antes.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../../tests/suporte/axe';
import {
  classificacaoDeTeste,
  origemDeTeste,
  produtoDeTeste,
  storeCarregada,
} from '../../../../../tests/suporte/entidades';
import { itemListadoDeTeste, vendaListadaDeTeste } from '../../../../../tests/suporte/vendaV2';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { ConfirmDialog } from '@plataforma/ui/componentes/ConfirmDialog';
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { FonteDeHistoricoPaginado } from '../../aplicacao/consultaHistorico';
import type { FonteDeIndicadoresDeVendas } from '../../aplicacao/relatoriosPortas';
import type { VendaListada } from '../../dominio/historicoV2';
import type { CancelarVenda, DependenciasDoHistorico } from './dependencias';
import type { EditarVenda } from './editar/useEditarVenda';
import { ProvedorDoHistorico } from './ProvedorDoHistorico';
import { TelaDoHistorico } from './TelaDoHistorico';
import { REGISTROS } from '../../../../../tests/suporte/registros';

const AGORA = new Date(2026, 11, 11, 15, 0);

const PRODUTOS = [
  produtoDeTeste({ id: 'p1', nome: 'Botton', precoCentavos: 9900, categoriaId: 'c_mudou', colecaoId: 'k_mudou' }),
  produtoDeTeste({ id: 'p2', nome: 'Adesivo', precoCentavos: 300 }),
];
const VENDAS: readonly VendaListada[] = [
  vendaListadaDeTeste({
    id: 'v1',
    origemId: 'o1',
    origemNome: 'Feira',
    registradaEm: new Date(2026, 11, 11, 10, 30),
    subtotalCentavos: 1600,
    totalCentavos: 1600,
    itensQtd: 2,
    itens: [
      itemListadoDeTeste({
        produtoId: 'p1',
        nome: 'Botton',
        quantidade: 2,
        precoUnitarioCentavos: 800,
        precoTabelaCentavos: 1000,
        custoUnitarioCentavos: 400,
        subtotalCentavos: 1600,
        totalCentavos: 1600,
        categoriaId: 'c1',
        categoriaNome: 'Bottons',
        colecaoId: 'k1',
        colecaoNome: 'Aurora',
        origemPreco: 'REGRA_PRODUTO',
      }),
    ],
  }),
  vendaListadaDeTeste({
    id: 'v2',
    origemId: 'o2',
    origemNome: 'Loja',
    pagamentos: [{ forma: 'credito', valorCentavos: 500, parcelas: 1, transacao: null }],
    taxaCentavos: 100,
    registradaEm: new Date(2026, 11, 10, 9, 0),
    subtotalCentavos: 600,
    descontoCentavos: 100,
    totalCentavos: 500,
    itensQtd: 2,
    itens: [
      itemListadoDeTeste({
        produtoId: 'p2',
        nome: 'Adesivo',
        quantidade: 2,
        precoUnitarioCentavos: 300,
        precoTabelaCentavos: 300,
        custoUnitarioCentavos: 100,
        subtotalCentavos: 600,
        descontoAlocadoCentavos: 100,
        totalCentavos: 500,
      }),
    ],
  }),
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

function abrir(
  vendas: readonly VendaListada[] = VENDAS,
  origemAtual = '',
  veCusto = true,
  fontes: Pick<DependenciasDoHistorico, 'fontePaginada' | 'fonteIndicadores'> = {},
) {
  const valor: DependenciasDoHistorico = {
    registros: REGISTROS,
    listas: {
      vendas: criarStoreDeColecao<readonly VendaListada[]>(vendas),
      origens: storeCarregada([origemDeTeste('o2', 'Loja'), origemDeTeste('o1', 'Feira')]),
      produtos: storeCarregada(PRODUTOS),
      saldos: storeCarregada({}),
      categorias: storeCarregada([classificacaoDeTeste('c1', 'Bottons')]),
      colecoes: storeCarregada([classificacaoDeTeste('k1', 'Aurora')]),
    },
    origemAtual: criarStoreDeColecao(origemAtual),
    editar,
    cancelar,
    veCusto,
    ...fontes,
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
    // O lucro só sai no botão (F14-T04.c; D-105).
    expect(screen.queryByText('R$ 10,00')).toBeNull();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Calcular lucro' })));
    expect(screen.getByText('R$ 10,00')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Recalcular' })).toBeNull();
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
    const amanha: readonly VendaListada[] = [
      ...VENDAS,
      { ...VENDAS[1]!, id: 'v3', origemNome: 'Bazar', registradaEm: new Date(2026, 11, 12, 10, 0) },
    ];
    abrir(amanha);
    expect(screen.queryByText('• Bazar')).toBeNull();
    expect((screen.getByLabelText('Fim do período') as HTMLInputElement).value).toBe('2026-12-11');
    vi.setSystemTime(new Date(2026, 11, 12, 11, 0));
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect((screen.getByLabelText('Fim do período') as HTMLInputElement).value).toBe('2026-12-12');
    // Os últimos 31 dias (F14-T04.c; D-105; antes, 90).
    expect((screen.getByLabelText('Início do período') as HTMLInputElement).value).toBe('2026-11-11');
    expect(screen.getByText('• Bazar')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Fim do período'), { target: { value: '2026-12-11' } });
    vi.setSystemTime(new Date(2026, 11, 13, 9, 0));
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect((screen.getByLabelText('Fim do período') as HTMLInputElement).value).toBe('2026-12-11');
    expect((screen.getByLabelText('Início do período') as HTMLInputElement).value).toBe('2026-11-11');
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
  it('D-29, D-30, D-13 e M11: omite lucro sem custo.ver, desconta comissão, soma só itens do filtro e não risca regra mais cara', async () => {
    const semCusto = abrir(VENDAS, '', false);
    expect(screen.queryByText('LUCRO BRUTO ESTIMADO')).toBeNull();
    semCusto.unmount();

    const vendaMista: readonly VendaListada[] = [
      vendaListadaDeTeste({
        id: 'v-mista',
        origemId: 'o1',
        origemNome: 'Feira',
        registradaEm: new Date(2026, 11, 11, 10, 30),
        subtotalCentavos: 3500,
        descontoCentavos: 0,
        totalCentavos: 3500,
        taxaCentavos: 0,
        comissaoCentavos: 350,
        itensQtd: 3,
        itens: [
          itemListadoDeTeste({
            produtoId: 'p1',
            nome: 'Botton',
            quantidade: 2,
            categoriaId: 'c1',
            categoriaNome: 'Bottons',
            precoTabelaCentavos: 1000,
            precoUnitarioCentavos: 1200,
            subtotalCentavos: 2400,
            descontoAlocadoCentavos: 0,
            totalCentavos: 2400,
            custoUnitarioCentavos: 400,
          }),
          itemListadoDeTeste({
            produtoId: 'p2',
            nome: 'Adesivo',
            quantidade: 1,
            categoriaId: 'c2',
            categoriaNome: 'Adesivos',
            precoTabelaCentavos: 1100,
            precoUnitarioCentavos: 1100,
            subtotalCentavos: 1100,
            descontoAlocadoCentavos: 0,
            totalCentavos: 1100,
            custoUnitarioCentavos: 100,
          }),
        ],
      }),
    ];
    abrir(vendaMista);
    // Regra cobrou mais caro (12 em vez de 10): preço de tabela (R$ 20,00 / R$ 31,00) não é riscado.
    expect(screen.queryByText('R$ 20,00')).toBeNull();
    // Sem filtro: lucro = 35 − 9 (custo) − 3,50 (comissão D-30) = 22,50
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Calcular lucro' })));
    expect(screen.getByText('R$ 22,50')).toBeTruthy();

    // Filtra categoria Bottons: soma só Botton (2 un., R$ 24,00, lucro = 24 − 8 − 2,40 = R$ 13,60).
    fireEvent.click(screen.getByText('Todas as categorias'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Bottons' }));
    expect(screen.getByText('2 un.')).toBeTruthy();
    // Outro filtro, outro pedido (D-105).
    expect(screen.queryByText('R$ 22,50')).toBeNull();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Calcular lucro' })));
    expect(screen.getByText('R$ 13,60')).toBeTruthy();
  });

  it('F14-T05 (AF-51): a lista e os indicadores que não puderam ser lidos mostram o motivo, e "Tentar de novo" relê', async () => {
    const semRede = erroApp('rede.indisponivel');
    const ouvirPrimeiraPagina = vi
      .fn<FonteDeHistoricoPaginado['ouvirPrimeiraPagina']>((_filtro, aoMudar) => {
        aoMudar({ vendas: VENDAS, proximoCursor: null, temMais: false });
        return () => undefined;
      })
      .mockImplementationOnce((_filtro, _aoMudar, aoFalhar) => {
        aoFalhar(semRede);
        return () => undefined;
      });
    const calcular = vi.fn<FonteDeIndicadoresDeVendas['calcular']>().mockRejectedValue(semRede);
    abrir(VENDAS, '', true, {
      fontePaginada: {
        buscarPagina: vi.fn<FonteDeHistoricoPaginado['buscarPagina']>(),
        ouvirPrimeiraPagina,
        contar: vi.fn<FonteDeHistoricoPaginado['contar']>(),
        listarParaCalculo: vi.fn<FonteDeHistoricoPaginado['listarParaCalculo']>(),
      },
      fonteIndicadores: {
        calcular,
        calcularLucro: vi.fn<FonteDeIndicadoresDeVendas['calcularLucro']>(),
      },
    });
    await act(async () => Promise.resolve());
    const alertas = () => screen.getAllByRole('alert').map((a) => a.textContent);
    expect(alertas()).toEqual([
      'Não foi possível calcular os indicadores: Falha de conexão. Verifique sua internet.',
      'Não foi possível carregar as vendas: Falha de conexão. Verifique sua internet.Tentar de novo',
    ]);
    expect(screen.queryByText('Nenhuma venda registrada')).toBeNull();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' })));
    expect(ouvirPrimeiraPagina).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
    expect(screen.getAllByText('Feira').length).toBeGreaterThan(0);
  });

  it('D-105: o lucro vai até 92 dias; acima, o botão fica desligado com o motivo', async () => {
    abrir();
    fireEvent.change(screen.getByLabelText('Início do período'), { target: { value: '2026-09-10' } }); // 92 dias até 11/12
    expect((screen.getByRole('button', { name: 'Calcular lucro' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.change(screen.getByLabelText('Início do período'), { target: { value: '2026-09-09' } });
    expect((screen.getByRole('button', { name: 'Calcular lucro' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Para o lucro, escolha um período de até 92 dias.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Início do período'), { target: { value: '' } });
    expect((screen.getByRole('button', { name: 'Calcular lucro' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
