// Contribuidor do resumo do dia (F6-T10.b; D-68, D-73; DoD-28): registrado no ponto de extensão v2 de vendas, soma
// no lote do registro, da edição e do cancelamento; o documento sai como o esquema exige e bate com o recálculo das
// vendas (invariante 7). Unidade de trabalho em memória, no layout `empresas`.
import { describe, expect, it } from 'vitest';

import {
  aplicarContribuidoresV2,
  criarRegistroDeContribuidoresDoLoteV2,
  type MudancaDaVendaV2,
} from '@modulos/vendas/publico/aplicacao';
import type { VendaV2 } from '@modulos/vendas/publico/dominio';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarContextoV2EmMemoria, DA_LOJA, erroDoEsquema } from '../../../../tests/suporte/contextoV2';
import { RESTO_DA_VENDA_V2 } from '../../../../tests/suporte/vendaV2';
import { COLECAO_DE_RESUMOS, RESUMOS } from '../colecoes';
import { resumoVazio, somarVendaNoResumo } from '../dominio/resumoDoDia';
import { ESQUEMAS_DE_RELATORIOS } from '../modulo.esquemas';
import { criarContribuidorDoResumo } from './contribuidorDoResumo';

const FUSO = 'America/Sao_Paulo';

const VENDA: VendaV2 = {
  ...RESTO_DA_VENDA_V2,
  status: 'ativa',
  registradaEm: new Date('2027-01-01T02:30:00Z'), // 23h30 de 31/12 em São Paulo
  vendedorUid: 'u1',
  origemId: 'feira',
  edicaoId: null,
  depositoId: 'd1',
  pagamentos: [{ forma: 'pix', valorCentavos: 9000, parcelas: 1, transacao: null }],
  itens: [
    {
      produtoId: 'p1',
      varianteId: 'p1',
      produtoVersao: 1,
      tipoProduto: 'simples',
      nome: 'Blusa',
      varianteDescricao: '',
      categoriaId: 'blusas',
      categoriaNome: 'Blusas',
      colecaoId: null,
      colecaoNome: null,
      unidade: 'un',
      quantidade: 2,
      precoTabelaCentavos: 5000,
      precoUnitarioCentavos: 5000,
      origemPreco: 'TABELA',
      subtotalCentavos: 10000,
      descontoAlocadoCentavos: 1000,
      totalCentavos: 9000,
    },
  ],
  subtotalCentavos: 10000,
  descontoCentavos: 1000,
  totalCentavos: 9000,
  taxaCentavos: 90,
  comissaoCentavos: 900,
  itensQtd: 2,
  estoqueAplicado: [{ varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 2 }],
};

/** O resumo sem os mapas vazios: o contribuidor nunca cria um mapa vazio. */
const semMapasVazios = (r: object) =>
  Object.fromEntries(Object.entries(r).filter(([c, v]) => !c.startsWith('por') || Object.keys(v as object).length > 0));

function preparar() {
  const { banco, ctx } = criarContextoV2EmMemoria([COLECAO_DE_RESUMOS]);
  const contribuidores = criarRegistroDeContribuidoresDoLoteV2()
    .registrar(
      'relatorios.resumoDoDia',
      criarContribuidorDoResumo({ resumos: criarContadoresV2(RESUMOS), fusoHorario: FUSO }),
    )
    .congelar();
  const operar = async (mudanca: MudancaDaVendaV2) => {
    const lote = ctx.unidadeDeTrabalho.lote();
    aplicarContribuidoresV2(contribuidores, mudanca, lote);
    const envio = lote.enviar();
    if (!envio.ok) throw new Error(JSON.stringify(envio.erro));
    await envio.valor.noServidor;
  };
  return { banco, operar };
}

describe('contribuidor do resumo do dia', () => {
  it('registro, edição e cancelamento: o resumo do dia da loja bate com as vendas e passa no esquema', async () => {
    const { banco, operar } = preparar();
    const editada: VendaV2 = { ...VENDA, pagamentos: [{ ...VENDA.pagamentos[0]!, forma: 'dinheiro' }] };
    const cancelada: VendaV2 = { ...editada, status: 'cancelada', estoqueAplicado: [] };
    await operar({ vendaId: 'v1', anterior: null, nova: VENDA, operacao: 'Venda-v1-1' });
    await operar({ vendaId: 'v2', anterior: null, nova: VENDA, operacao: 'Venda-v2-1' });
    await operar({ vendaId: 'v1', anterior: VENDA, nova: editada, operacao: 'Venda-v1-2' });

    const caminho = `${DA_LOJA}/Resumos/2026-12-31`;
    let doc = banco.ler(caminho);
    expect(erroDoEsquema(ESQUEMAS_DE_RELATORIOS, RESUMOS, doc)).toBeNull();
    expect(doc).toMatchObject({
      ...semMapasVazios(somarVendaNoResumo(somarVendaNoResumo(resumoVazio(), VENDA), editada)),
      ultimaOperacao: 'Venda-v1-2',
    });

    await operar({ vendaId: 'v1', anterior: editada, nova: cancelada, operacao: 'Venda-v1-3' });
    doc = banco.ler(caminho);
    expect(erroDoEsquema(ESQUEMAS_DE_RELATORIOS, RESUMOS, doc)).toBeNull();
    expect(doc).toMatchObject(semMapasVazios(somarVendaNoResumo(somarVendaNoResumo(resumoVazio(), VENDA), cancelada)));
    expect(doc).toMatchObject({ vendas: 1, canceladas: 1, totalCentavos: 9000, ultimaOperacao: 'Venda-v1-3' });
    expect(banco.ler(`${DA_LOJA}/Resumos/2027-01-01`)).toBeNull();
  });

  it('o contribuidor recebe só criar e mesclar', () => {
    let recebidas: string[] = [];
    const contribuidores = criarRegistroDeContribuidoresDoLoteV2().registrar('espiao', {
      contribuir: (_m, escritas) => {
        recebidas = Object.keys(escritas);
      },
    });
    const nada = () => undefined;
    aplicarContribuidoresV2(
      contribuidores,
      { vendaId: 'v1', anterior: null, nova: VENDA, operacao: 'Venda-v1-1' },
      { criar: nada, mesclar: nada, atualizarParcial: nada, incrementar: nada },
    );
    expect(recebidas.sort()).toEqual(['criar', 'mesclar']);
  });
});
