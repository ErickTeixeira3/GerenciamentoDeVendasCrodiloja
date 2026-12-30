// @vitest-environment jsdom
// Editar venda (F5-T04.b; VENEDI-01 a VENEDI-14; A8, M12, M19): o formulário nasce da venda uma vez só, Enter não
// salva, ESC e o fundo não fecham, a prévia do estoque e o documento gravado são os de antes. Desde a F13-T06 (AF-25),
// a venda é a `VendaListada` (em centavos), os produtos são as entidades com o saldo, e o que vai ao `editar` é a
// edição v2 (`EdicaoDaVendaV2`, com o cálculo do domínio em `calculo`); os cenários e os números são os de antes.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { filaDeConfirmacao } from '@plataforma/ui/confirmacao/confirmar';
import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/produtosDaTela';
import { violacoesGraves } from '../../../../../../tests/suporte/axe';
import { produtoDeTeste } from '../../../../../../tests/suporte/entidades';
import { itemListadoDeTeste, vendaListadaDeTeste } from '../../../../../../tests/suporte/vendaV2';
import type { VendaListada } from '../../../dominio/historicoV2';
import type { FonteDeEdicaoV2 } from '../dependencias';
import { EditarVendaModal } from './EditarVendaModal';
import type { EditarVenda } from './useEditarVenda';
import { REGISTROS } from '../../../../../../tests/suporte/registros';

const VENDA: VendaListada = vendaListadaDeTeste({
  id: 'v1',
  origemId: 'o1',
  origemNome: 'Feira A',
  pagamentos: [{ forma: 'dinheiro', valorCentavos: 1800, parcelas: 1, transacao: null }],
  observacoes: 'troca',
  subtotalCentavos: 2000,
  descontoCentavos: 200,
  totalCentavos: 1800,
  taxaCentavos: 0,
  itensQtd: 2,
  itens: [
    itemListadoDeTeste({
      produtoId: 'p1',
      nome: 'Botton',
      quantidade: 2,
      precoUnitarioCentavos: 1000,
      precoTabelaCentavos: 1000,
      custoUnitarioCentavos: 400,
      subtotalCentavos: 2000,
      descontoAlocadoCentavos: 200,
      totalCentavos: 1800,
    }),
  ],
  // O que a venda baixou: as 2 unidades no depósito dela (F13-T06: a venda listada sempre traz o `estoqueAplicado`).
  estoqueAplicado: [{ varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 2 }],
});
const ORIGENS = [
  { id: 'o1', nome: 'Feira A' },
  { id: 'o2', nome: 'Loja B' },
];
/** O produto da tela: a entidade com o saldo dos depósitos. */
const produto = (p: Parameters<typeof produtoDeTeste>[0], estoque: number): ProdutoDaTela => ({
  ...produtoDeTeste(p),
  estoque,
  estoquePorDeposito: {},
});
const PRODUTOS: readonly ProdutoDaTela[] = [
  produto({ id: 'p1', nome: 'Botton', precoCentavos: 1000, custoCentavos: 400 }, 5),
  produto({ id: 'p2', nome: 'Adesivo', precoCentavos: 350, custoCentavos: 100 }, 8),
];

let sucessos: string[];
let erros: string[];
let editar: ReturnType<typeof vi.fn<EditarVenda>>;
let aoFechar: ReturnType<typeof vi.fn<() => void>>;

beforeEach(() => {
  sucessos = [];
  erros = [];
  vi.spyOn(toast, 'success').mockImplementation((m) => void sucessos.push(m));
  vi.spyOn(toast, 'error').mockImplementation((m) => void erros.push(m));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  editar = vi.fn<EditarVenda>(() => Promise.resolve(sucesso(undefined)));
  aoFechar = vi.fn<() => void>();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const abrir = (venda: VendaListada = VENDA, edicaoV2?: FonteDeEdicaoV2, veCusto = true) =>
  render(
    <EditarVendaModal
      venda={venda}
      registros={REGISTROS}
      origens={ORIGENS}
      produtos={PRODUTOS}
      editar={editar}
      veCusto={veCusto}
      {...(edicaoV2 ? { edicaoV2 } : {})}
      aoFechar={aoFechar}
    />,
  );
const salvar = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Alterações' }));
  });
};

describe('EditarVendaModal', () => {
  it('mostra a venda: origem, forma, observações, itens, totais e a prévia sem mudança; sem violações graves', async () => {
    abrir();
    expect(screen.getByRole('dialog', { name: 'Editar Venda' })).toBeTruthy();
    expect((screen.getByLabelText('Origem / Feira:') as HTMLSelectElement).value).toBe('o1');
    expect(screen.getByRole('button', { name: 'Dinheiro', pressed: true })).toBeTruthy();
    expect((screen.getByLabelText('Observações (opcional):') as HTMLInputElement).value).toBe('troca');
    expect(screen.getByText('(1 item)')).toBeTruthy();
    expect((screen.getByLabelText('Quantidade de Botton') as HTMLInputElement).value).toBe('2');
    expect(screen.getByText('R$ 20,00', { selector: 'span[class*="valorDoSubtotal"]' })).toBeTruthy();
    expect(screen.getByText('- R$ 2,00')).toBeTruthy();
    expect(screen.getByText('R$ 18,00')).toBeTruthy();
    expect(screen.getByText('R$ 10,00', { selector: 'span[class*="lucro"]' })).toBeTruthy();
    expect(screen.getByText(/Nenhuma alteração de quantidade/)).toBeTruthy();
    expect(await violacoesGraves()).toEqual([]);
  });

  it('[A8] Enter num campo não salva; ESC e o clique no fundo não fecham (VENEDI-14)', () => {
    abrir();
    const obs = screen.getByLabelText('Observações (opcional):');
    fireEvent.submit(obs.closest('form') as HTMLFormElement);
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('dialog').parentElement as HTMLElement);
    expect(editar).not.toHaveBeenCalled();
    expect(aoFechar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it('a quantidade, o produto novo (preço de tabela, M19) e a prévia do estoque', () => {
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Diminuir a quantidade de Botton' }));
    expect(screen.getByRole('button', { name: 'Diminuir a quantidade de Botton' })).toHaveProperty('disabled', true);
    expect(screen.getByText('+1 estornará ao estoque')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Produto' }));
    const busca = screen.getByLabelText('Buscar produto do catálogo por nome...');
    expect(document.activeElement).toBe(busca);
    fireEvent.change(busca, { target: { value: 'ades' } });
    expect(screen.getByText('Estoque: 8')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Adesivo/ }));
    expect(screen.queryByLabelText('Buscar produto do catálogo por nome...')).toBeNull();
    expect(screen.getByText('(2 itens)')).toBeTruthy();
    expect(screen.getByText('-1 baixará do estoque')).toBeTruthy();
    expect((screen.getByLabelText('Quantidade de Adesivo') as HTMLInputElement).value).toBe('1');
  });

  it('salva o documento de antes: origem e forma novas, preço manual, desconto como digitado e a auditoria', async () => {
    abrir();
    fireEvent.change(screen.getByLabelText('Origem / Feira:'), { target: { value: 'o2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Pix' }));
    fireEvent.change(screen.getByLabelText('Preço Un. (R$):'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('Desconto Aplicado (R$):'), { target: { value: '5' } });
    await salvar();

    expect(editar).toHaveBeenCalledTimes(1);
    const [id, edicao] = editar.mock.calls[0] ?? [];
    expect(id).toBe('v1');
    // F13-T06: a edição v2. A auditoria do desconto de antes (digitado à mão, R$ 5,00) é o ajuste MANUAL com a
    // configuração como digitada; o preço manual é a origem de preço `MANUAL` (antes, `EDICAO_MANUAL`).
    expect(edicao).toMatchObject({
      origemId: 'o2',
      origemNome: 'Loja B',
      origemAlterada: true,
      formaPagamento: 'pix',
      observacoes: 'troca',
      calculo: {
        descontoCentavos: 500,
        subtotalCentavos: 2400,
        totalCentavos: 1900,
        liquidoCentavos: 1900,
        ajustes: [{ tipo: 'MANUAL', config: { modo: 'valor', centavos: 500 }, valorCentavos: 500, automatico: false }],
      },
    });
    expect(edicao?.calculo.itens).toMatchObject([
      { produtoId: 'p1', quantidade: 2, precoUnitarioCentavos: 1200, origemPreco: 'MANUAL' },
    ]);
    expect(sucessos).toEqual(['Venda atualizada com sucesso! O estoque foi recalculado.']);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it('sem itens, não salva; a recusa do servidor fica no modal, com a mensagem', async () => {
    abrir();
    fireEvent.click(screen.getByRole('button', { name: /^Remover: / }));
    expect(screen.getByText(/Nenhum item restante na venda!/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Salvar Alterações' })).toHaveProperty('disabled', true);
    cleanup();

    editar.mockResolvedValue(falha(erroApp('vendas.canceladaNaoEdita')));
    abrir();
    await salvar();
    expect(erros).toHaveLength(1);
    expect(erros[0]).toMatch(/^Erro ao salvar alterações da venda: /);
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it('sem origem, avisa e não salva', async () => {
    abrir({ ...VENDA, origemId: '' });
    await salvar();
    expect(erros).toEqual(['Por favor, selecione uma origem/feira para a venda.']);
    expect(editar).not.toHaveBeenCalled();
  });

  it('[M12] uma venda nova da lista (mesma chave) não apaga o que está sendo editado', () => {
    const { rerender } = abrir();
    fireEvent.change(screen.getByLabelText('Observações (opcional):'), { target: { value: 'editando' } });
    rerender(
      <EditarVendaModal
        venda={{ ...VENDA, observacoes: 'de outro aparelho' }}
        registros={REGISTROS}
        origens={ORIGENS}
        produtos={PRODUTOS}
        editar={editar}
        aoFechar={aoFechar}
      />,
    );
    expect((screen.getByLabelText('Observações (opcional):') as HTMLInputElement).value).toBe('editando');
  });

  it('F7-T04: troca de origem mantém preço até "Reaplicar preços", marca inativo (M19), oculta lucro sem custo.ver e envia versaoEsperada', async () => {
    const fonte: FonteDeEdicaoV2 = {
      carregarContexto: async () => ({
        regra: null,
        promocoes: [],
        pagamentos: {
          debito: {
            taxa: { ativo: true, ajuste: { modo: 'percentual', bp: bp(200) } },
            desconto: { ativo: false, ajuste: { modo: 'percentual', bp: bp(0) } },
          },
        },
        produtosPorId: new Map(),
        semContextoHistorico: false,
      }),
      carregarRegraVigente: async () => ({
        regra: {
          id: 'o2',
          origemId: 'o2',
          origemNome: 'Loja B',
          ativo: true,
          comissao: { modo: 'percentual', bp: bp(500) },
          descontoPadrao: null,
          precosPorProduto: { p1: centavos(750) },
          precosPorColecao: {},
          precosPorCategoria: {},
        },
        versao: 3,
      }),
      lerDepositoDaOrigem: async () => 'd2',
      carregarProdutoVigente: async (id) => ({
        produtoId: id,
        versao: 2,
        nome: 'Descontinuado',
        precoTabelaCentavos: centavos(400),
        categoriaId: null,
        colecaoId: null,
        ativo: false,
        tipo: 'simples',
        unidade: 'un',
      }),
    };
    const vendaV2: VendaListada = {
      ...VENDA,
      versao: 4,
      versaoMotor: 'checkout@2',
      contextoPreco: { regra: null, promocoes: [], pagamentos: { versao: 1 } },
      descontoCentavos: 0,
      totalCentavos: 2000,
      ajustes: [],
      descontosDesligados: [],
    };
    render(
      <EditarVendaModal
        venda={vendaV2}
        registros={REGISTROS}
        origens={ORIGENS}
        produtos={[...PRODUTOS, produto({ id: 'p3', nome: 'Descontinuado', precoCentavos: 400, ativo: false }, 1)]}
        editar={editar}
        edicaoV2={fonte}
        veCusto={false}
        aoFechar={aoFechar}
      />,
    );
    expect(screen.queryByText('Lucro Bruto Estimado:')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Produto' }));
    expect(screen.getByText('Inativo')).toBeTruthy();

    await act(async () => {
      fireEvent.change(screen.getByLabelText('Origem / Feira:'), { target: { value: 'o2' } });
    });
    const botaoReaplicar = await screen.findByRole('button', { name: 'Reaplicar preços da nova origem' });
    // Preço continua R$ 10,00 (S-03) antes de clicar no botão
    expect((screen.getByLabelText('Preço Un. (R$):') as HTMLInputElement).value).toBe('10');
    await act(async () => {
      fireEvent.click(botaoReaplicar);
    });
    expect((screen.getByLabelText('Preço Un. (R$):') as HTMLInputElement).value).toBe('7.5');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Débito' }));
    });
    await salvar();
    expect(editar).toHaveBeenCalledWith(
      'v1',
      expect.objectContaining({
        versaoEsperada: 4,
        origemId: 'o2',
        depositoId: 'd2',
        calculo: expect.objectContaining({
          taxaCentavos: 30, // 2% de R$ 15,00 (2 x 7,50)
          comissaoCentavos: 75, // 5% de R$ 15,00
        }),
      }),
    );
  });

  it('corrige corrida: carregamento inicial tardio não sobrescreve a regra da nova origem escolhida antes', async () => {
    let liberarContexto!: (v: Awaited<ReturnType<FonteDeEdicaoV2['carregarContexto']>>) => void;
    const fonteCorrida: FonteDeEdicaoV2 = {
      carregarContexto: () => new Promise((resolve) => void (liberarContexto = resolve)),
      carregarRegraVigente: async () => ({
        regra: {
          id: 'o2',
          origemId: 'o2',
          origemNome: 'Loja B',
          ativo: true,
          comissao: { modo: 'percentual', bp: bp(500) },
          descontoPadrao: null,
          precosPorProduto: {},
          precosPorColecao: {},
          precosPorCategoria: {},
        },
        versao: 1,
      }),
      lerDepositoDaOrigem: async () => null,
      carregarProdutoVigente: async () => null,
    };
    abrir(VENDA, fonteCorrida, true);
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Origem / Feira:'), { target: { value: 'o2' } });
    });
    await act(async () => {
      liberarContexto({
        regra: null,
        promocoes: [],
        pagamentos: {},
        produtosPorId: new Map(),
        semContextoHistorico: true,
      });
    });
    await salvar();
    expect(editar).toHaveBeenCalledWith(
      'v1',
      expect.objectContaining({ origemId: 'o2', calculo: expect.objectContaining({ comissaoCentavos: 90 }) }),
    );
  });

  it('F7-T10: limita desconto ao subtotal e pede confirmação ao salvar venda de R$ 0,00', async () => {
    const warnings: string[] = [];
    vi.spyOn(toast, 'warning').mockImplementation((m) => void warnings.push(m));
    abrir();
    const campoDesconto = screen.getByLabelText('Desconto Aplicado (R$):') as HTMLInputElement;
    fireEvent.change(campoDesconto, { target: { value: '50' } });
    expect(warnings).toContain('O desconto não pode ultrapassar o subtotal da venda.');
    expect(campoDesconto.value).toBe('20');

    const pedir = vi.spyOn(filaDeConfirmacao, 'pedir').mockResolvedValueOnce(false);
    await salvar();
    expect(pedir).toHaveBeenCalledTimes(1);
    expect(editar).not.toHaveBeenCalled();

    pedir.mockResolvedValueOnce(true);
    await salvar();
    expect(editar).toHaveBeenCalledTimes(1);
  });
});
