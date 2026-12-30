// @vitest-environment jsdom
// Editar venda: as correções da F11-T04.b (AF-04, AF-05, VENEDI-09). Cada caso falhava antes da correção. Desde a
// F13-T06 (AF-25), a venda é a `VendaListada` e o que vai ao `editar` é a edição v2 (`EdicaoDaVendaV2`).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, sucesso } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/produtosDaTela';
import { produtoDeTeste } from '../../../../../../tests/suporte/entidades';
import { itemListadoDeTeste, vendaListadaDeTeste } from '../../../../../../tests/suporte/vendaV2';
import type { AjusteDaVendaV2 } from '../../../dominio/vendaV2';
import type { VendaListada } from '../../../dominio/historicoV2';
import type { FonteDeEdicaoV2 } from '../dependencias';
import { EditarVendaModal, type PropsDoEditarVendaModal } from './EditarVendaModal';
import type { EditarVenda } from './useEditarVenda';
import { REGISTROS } from '../../../../../../tests/suporte/registros';

const ITEM = itemListadoDeTeste({
  produtoId: 'p1',
  nome: 'Botton',
  quantidade: 2,
  precoUnitarioCentavos: 1000,
  precoTabelaCentavos: 1000,
  custoUnitarioCentavos: 400,
  subtotalCentavos: 2000,
  descontoAlocadoCentavos: 200,
  totalCentavos: 1800,
});
const ORIGENS = [
  { id: 'o1', nome: 'Feira A' },
  { id: 'o2', nome: 'Loja B' },
];
const produto = (p: Parameters<typeof produtoDeTeste>[0], estoque: number): ProdutoDaTela => ({
  ...produtoDeTeste(p),
  estoque,
  estoquePorDeposito: {},
});
const PRODUTOS: readonly ProdutoDaTela[] = [
  produto({ id: 'p1', nome: 'Botton', precoCentavos: 1000, custoCentavos: 400 }, 5),
  produto({ id: 'p2', nome: 'Adesivo', precoCentavos: 350, custoCentavos: 100, categoriaId: 'c1', colecaoId: 'k1' }, 8),
];
// Uma venda v2 de R$ 20,00 com R$ 2,00 de promoção automática, no depósito d1.
const VENDA_V2: VendaListada = vendaListadaDeTeste({
  id: 'v1',
  versao: 3,
  origemId: 'o1',
  origemNome: 'Feira A',
  versaoMotor: 'checkout@2',
  depositoId: 'd1',
  contextoPreco: { regra: { id: 'o1', versao: 2 }, promocoes: [{ id: 'pr1', versao: 1 }], pagamentos: { versao: 1 } },
  subtotalCentavos: 2000,
  descontoCentavos: 200,
  totalCentavos: 1800,
  itensQtd: 2,
  ajustes: [
    {
      chave: 'promocao:pr1',
      tipo: 'PROMOCAO',
      refId: 'pr1',
      nome: 'Leve 2',
      config: { modo: 'valor', centavos: centavos(200) },
      baseCentavos: 2000,
      valorCentavos: 200,
      automatico: true,
    },
  ],
  descontosDesligados: [],
  itens: [ITEM],
  estoqueAplicado: [{ varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 2 }],
});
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

const abrir = async (venda: VendaListada, extra: Partial<PropsDoEditarVendaModal> = {}) => {
  await act(async () => {
    render(
      <EditarVendaModal
        venda={venda}
        registros={REGISTROS}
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
const documentoSalvo = () => editar.mock.calls[0]?.[1];

describe('EditarVendaModal: correções da F11-T04.b', () => {
  it('[AF-04] a venda antiga guarda os ajustes gravados ao salvar sem mexer no desconto', async () => {
    const legado: AjusteDaVendaV2 = {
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
      descontoCentavos: 300,
      totalCentavos: 1700,
      ajustes: [legado],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar a quantidade de Botton' }));
    await salvar();
    expect(documentoSalvo()?.calculo).toMatchObject({ descontoCentavos: 300, ajustes: [legado] });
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
    expect(documentoSalvo()?.calculo.itens).toMatchObject([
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

describe('EditarVendaModal: só o que valia na venda (F15-T05.b, AF-60, AF-61)', () => {
  it('[AF-61] a quantidade com casa decimal vira inteira, e a tela continua de pé', async () => {
    await abrir(VENDA_V2);
    const campo = screen.getByRole('spinbutton', { name: 'Quantidade de Botton' });
    fireEvent.change(campo, { target: { value: '3.5' } });
    expect(campo).toHaveProperty('value', '3');
    await salvar();
    expect(documentoSalvo()?.calculo.itens).toMatchObject([{ produtoId: 'p1', quantidade: 3 }]);
  });

  it('[AF-60] a venda antiga salva a comissão gravada com a linha dela', async () => {
    const comissao = {
      tipo: 'origem',
      refId: 'o1',
      beneficiarioUid: null,
      config: null,
      baseCentavos: 1800,
      valorCentavos: 90,
    } as const;
    await abrir({
      ...VENDA_V2,
      legado: true,
      contextoPreco: null,
      comissaoCentavos: 90,
      comissoes: [comissao],
    });
    await salvar();
    expect(documentoSalvo()?.calculo).toMatchObject({ comissaoCentavos: 90, comissoes: [comissao] });
  });

  it('[AF-60] voltar à origem da venda repõe a regra que valeu nela, sem procurar outra', async () => {
    const regraDaVenda = { ...REGRA_O2, id: 'o1', origemId: 'o1', precosPorProduto: { p1: centavos(990) } };
    const contexto = await fonte().carregarContexto(VENDA_V2);
    const carregarRegraVigente = vi.fn<FonteDeEdicaoV2['carregarRegraVigente']>(async () => ({
      regra: REGRA_O2,
      versao: 5,
    }));
    await abrir(VENDA_V2, {
      edicaoV2: fonte({ carregarContexto: async () => ({ ...contexto, regra: regraDaVenda }), carregarRegraVigente }),
    });
    await trocarOrigem('o2');
    await trocarOrigem('o1');
    expect(carregarRegraVigente.mock.calls).toEqual([['o2', VENDA_V2.registradaEm, false]]);
    await salvar();
    // A comissão de 5% da regra da venda, e nenhum contexto novo: a origem não mudou.
    expect(documentoSalvo()?.calculo.comissoes).toMatchObject([{ refId: 'o1' }]);
    expect(documentoSalvo()).not.toHaveProperty('contextoPreco');
  });
});

describe('EditarVendaModal: a leitura do produto e da regra (F14-T05, AF-51)', () => {
  const escolherAdesivo = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Produto' }));
    fireEvent.change(screen.getByLabelText('Buscar produto do catálogo por nome...'), { target: { value: 'ades' } });
    fireEvent.click(screen.getByRole('button', { name: /Adesivo/ }));
  };
  const botaoSalvar = () => screen.getByRole('button', { name: 'Salvar Alterações' });

  it('o produto escolhido trava o Salvar até a versão da data da venda ser lida', async () => {
    let entregar: (v: null) => void = () => undefined;
    const carregarProdutoVigente = vi
      .fn<FonteDeEdicaoV2['carregarProdutoVigente']>()
      .mockReturnValueOnce(new Promise((resolver) => (entregar = resolver)));
    await abrir(VENDA_V2, { edicaoV2: fonte({ carregarProdutoVigente }) });
    escolherAdesivo();
    // Antes, salvar agora gravava a venda sem o produto escolhido (VENEDI-01).
    expect(botaoSalvar()).toHaveProperty('disabled', true);
    await act(async () => entregar(null));
    expect(botaoSalvar()).toHaveProperty('disabled', false);
    await salvar();
    expect(documentoSalvo()?.calculo.itens).toMatchObject([{ produtoId: 'p1' }, { produtoId: 'p2' }]);
  });

  it('sem rede e fora do cache, o produto não entra e o motivo aparece', async () => {
    const carregarProdutoVigente = () => Promise.reject(erroApp('rede.indisponivel'));
    await abrir(VENDA_V2, { edicaoV2: fonte({ carregarProdutoVigente }) });
    escolherAdesivo();
    await act(async () => Promise.resolve());
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('Não foi possível adicionar o produto'));
    expect(botaoSalvar()).toHaveProperty('disabled', false);
    await salvar();
    expect(documentoSalvo()?.calculo.itens).toMatchObject([{ produtoId: 'p1' }]);
  });

  it('o Reaplicar espera a regra da origem escolhida (VENEDI-03)', async () => {
    let entregar: (v: { regra: typeof REGRA_O2; versao: number }) => void = () => undefined;
    const carregarRegraVigente = vi
      .fn<FonteDeEdicaoV2['carregarRegraVigente']>()
      .mockReturnValueOnce(new Promise((resolver) => (entregar = resolver)));
    await abrir(VENDA_V2, { edicaoV2: fonte({ carregarRegraVigente }) });
    await trocarOrigem('o2');
    const reaplicar = screen.getByRole('button', { name: 'Reaplicar preços da nova origem' });
    // Antes, reaplicar agora usava a regra da origem anterior.
    expect(reaplicar).toHaveProperty('disabled', true);
    await act(async () => entregar({ regra: REGRA_O2, versao: 5 }));
    expect(reaplicar).toHaveProperty('disabled', false);
  });
});
