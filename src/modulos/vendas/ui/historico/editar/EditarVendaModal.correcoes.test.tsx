// @vitest-environment jsdom
// Editar venda: as correções da F11-T04.b (AF-04, AF-05, VENEDI-09). Cada caso falhava antes da correção.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { sucesso } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import type { ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { FonteDeEdicaoV2 } from '../dependencias';
import { EditarVendaModal, type PropsDoEditarVendaModal } from './EditarVendaModal';
import type { EditarVenda } from './useEditarVenda';

const ITEM = {
  produtoId: 'p1',
  varianteId: 'p1',
  nome: 'Botton',
  quantidade: 2,
  precoUnitarioCentavos: 1000,
  precoTabelaCentavos: 1000,
  precoUnitario: 10,
  precoOriginal: 10,
  precoCusto: 4,
  subtotal: 20,
};
const ORIGENS = [
  { id: 'o1', nome: 'Feira A' },
  { id: 'o2', nome: 'Loja B' },
];
const PRODUTOS: ObjetoDeTelaV1[] = [
  { id: 'p1', nome: 'Botton', preco: 10, precoCusto: 4, estoque: 5 },
  { id: 'p2', nome: 'Adesivo', preco: 3.5, precoCusto: 1, estoque: 8, categoriaId: 'c1', colecaoId: 'k1' },
];
// Uma venda v2 de R$ 20,00 com R$ 2,00 de promoção automática, no depósito d1.
const VENDA_V2: ObjetoDeTelaV1 = {
  id: 'v1',
  versao: 3,
  origemId: 'o1',
  eventoId: 'o1',
  origemNome: 'Feira A',
  formaPagamento: 'pix',
  versaoMotor: 'checkout@2',
  depositoId: 'd1',
  contextoPreco: { regra: { id: 'o1', versao: 2 }, promocoes: [{ id: 'pr1', versao: 1 }], pagamentos: { versao: 1 } },
  desconto: 2,
  descontoCentavos: 200,
  ajustes: [
    {
      chave: 'promocao:pr1',
      tipo: 'PROMOCAO',
      refId: 'pr1',
      nome: 'Leve 2',
      config: { modo: 'valor', centavos: 200 },
      baseCentavos: 2000,
      valorCentavos: 200,
      automatico: true,
    },
  ],
  descontosDesligados: [],
  itens: [ITEM],
  estoqueAplicado: [{ varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 2 }],
};
const REGRA_O2 = {
  id: 'o2',
  origemId: 'o2',
  origemNome: 'Loja B',
  ativo: true,
  comissao: { modo: 'percentual' as const, bp: bp(500) },
  descontoPadrao: null,
  precosPorProduto: { p1: centavos(750) },
  precosPorColecao: {},
  precosPorCategoria: {},
};

const fonte = (extra: Partial<FonteDeEdicaoV2> = {}): FonteDeEdicaoV2 => ({
  carregarContexto: async () => ({
    regra: null,
    promocoes: [],
    pagamentos: {},
    produtosPorId: new Map(),
    semContextoHistorico: false,
  }),
  carregarRegraVigente: async () => ({ regra: REGRA_O2, versao: 5 }),
  lerDepositoDaOrigem: async () => 'd2',
  carregarProdutoVigente: async () => null,
  ...extra,
});

let editar: ReturnType<typeof vi.fn<EditarVenda>>;

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => undefined);
  vi.spyOn(toast, 'error').mockImplementation(() => undefined);
  editar = vi.fn<EditarVenda>(() => Promise.resolve(sucesso(undefined)));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const abrir = async (venda: ObjetoDeTelaV1, extra: Partial<PropsDoEditarVendaModal> = {}) => {
  await act(async () => {
    render(
      <EditarVendaModal
        venda={venda}
        origens={ORIGENS}
        produtos={PRODUTOS}
        editar={editar}
        aoFechar={() => undefined}
        {...extra}
      />,
    );
  });
};
const salvar = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Alterações' }));
  });
};
const trocarOrigem = async (id: string) => {
  await act(async () => {
    fireEvent.change(screen.getByLabelText('Origem / Feira:'), { target: { value: id } });
  });
};
const documentoSalvo = () => editar.mock.calls[0]?.[1] ?? {};

describe('EditarVendaModal: correções da F11-T04.b', () => {
  it('[AF-04] a venda antiga guarda os ajustes gravados ao salvar sem mexer no desconto', async () => {
    const legado = {
      chave: 'legado',
      tipo: 'LEGADO',
      refId: null,
      nome: 'Desconto (venda antiga)',
      config: null,
      baseCentavos: 2000,
      valorCentavos: 300,
      automatico: false,
    };
    await abrir({
      ...VENDA_V2,
      legado: true,
      contextoPreco: null,
      desconto: 3,
      descontoCentavos: 300,
      ajustes: [legado],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar a quantidade de Botton' }));
    await salvar();
    expect(documentoSalvo()).toMatchObject({ descontoCentavos: 300, ajustes: [legado] });
  });

  it('[AF-05] o campo de desconto abre com o desconto manual, e não com o automático', async () => {
    await abrir(VENDA_V2);
    expect((screen.getByLabelText('Desconto Aplicado (R$):') as HTMLInputElement).value).toBe('0');
  });

  it('[AF-05] um erro ao carregar o contexto aparece e trava o Salvar', async () => {
    await abrir(VENDA_V2, { edicaoV2: fonte({ carregarContexto: () => Promise.reject(new Error('sem rede')) }) });
    expect(screen.getByRole('alert').textContent).toContain('sem rede');
    expect(screen.getByRole('button', { name: 'Salvar Alterações' })).toHaveProperty('disabled', true);
  });

  it('[AF-05] um erro ao trocar a origem aparece e trava o Salvar até a origem carregar', async () => {
    const carregarRegraVigente = vi
      .fn<FonteDeEdicaoV2['carregarRegraVigente']>()
      .mockRejectedValueOnce(new Error('sem rede'))
      .mockResolvedValue({ regra: REGRA_O2, versao: 5 });
    await abrir(VENDA_V2, { edicaoV2: fonte({ carregarRegraVigente }) });
    expect(screen.getByRole('button', { name: 'Salvar Alterações' })).toHaveProperty('disabled', false);
    await trocarOrigem('o2');
    expect(screen.getByRole('alert').textContent).toContain('sem rede');
    expect(screen.getByRole('button', { name: 'Salvar Alterações' })).toHaveProperty('disabled', true);
    await trocarOrigem('o1');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Salvar Alterações' })).toHaveProperty('disabled', false);
  });

  it('[AF-05] o produto adicionado leva os nomes de categoria e coleção', async () => {
    const nomes = {
      categoria: (id: string) => ({ c1: 'Bottons' })[id],
      colecao: (id: string) => ({ k1: 'Aurora' })[id],
    };
    await abrir(VENDA_V2, { nomes });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Produto' }));
    fireEvent.change(screen.getByLabelText('Buscar produto do catálogo por nome...'), { target: { value: 'ades' } });
    fireEvent.click(screen.getByRole('button', { name: /Adesivo/ }));
    await salvar();
    expect(documentoSalvo()['itens']).toMatchObject([
      { produtoId: 'p1' },
      { produtoId: 'p2', categoriaNome: 'Bottons', colecaoNome: 'Aurora' },
    ]);
  });

  it('[AF-05] trocar a origem troca a regra do contextoPreco; sem trocar, o contexto não vai', async () => {
    await abrir(VENDA_V2, { edicaoV2: fonte() });
    await salvar();
    expect(documentoSalvo()).not.toHaveProperty('contextoPreco');
    editar.mockClear();

    await trocarOrigem('o2');
    await salvar();
    expect(documentoSalvo()).toMatchObject({
      origemId: 'o2',
      depositoId: 'd2',
      contextoPreco: {
        regra: { id: 'o2', versao: 5 },
        promocoes: [{ id: 'pr1', versao: 1 }],
        pagamentos: { versao: 1 },
      },
    });
  });

  it('[VENEDI-09] a prévia usa a conta da gravação: a origem com outro depósito devolve num e baixa no outro', async () => {
    await abrir(VENDA_V2, { edicaoV2: fonte() });
    expect(screen.getByText(/Nenhuma alteração de quantidade/)).toBeTruthy();
    await trocarOrigem('o2');
    expect(screen.getByText(/\(depósito da venda\): 2 un\. ➔ 0 un\./)).toBeTruthy();
    expect(screen.getByText('+2 estornará ao estoque')).toBeTruthy();
    expect(screen.getByText(/\(depósito da nova origem\): 0 un\. ➔ 2 un\./)).toBeTruthy();
    expect(screen.getByText('-2 baixará do estoque')).toBeTruthy();
  });

  it('[VENEDI-09] a prévia parte do que a venda baixou de fato (`estoqueAplicado`), e não só das linhas', async () => {
    // A venda gravada baixou 1 (por exemplo, ajustada em outro aparelho); as linhas dizem 2.
    await abrir({
      ...VENDA_V2,
      estoqueAplicado: [{ varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 1 }],
    });
    expect(screen.getByText(/1 un\. ➔ 2 un\./)).toBeTruthy();
    expect(screen.getByText('-1 baixará do estoque')).toBeTruthy();
  });
});
