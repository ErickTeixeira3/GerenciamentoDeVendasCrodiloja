// A edição v2 da tela → `VendaV2` no repositório (F7-T04, F13-T06; §5.7, D-13, D-15; AF-25). Mantido em módulo
// próprio para não inflar `repositoriosV2.ts`. Desde a F13-T06, a tela manda a `EdicaoDaVendaV2` (o cálculo do
// domínio de edição, em centavos), e não o documento no formato da tela de hoje.
import type { EdicaoDaVendaV2 } from '../aplicacao/vendasV2';
import { normalizarOrigemPrecoV2 } from '../dominio/edicao/edicaoV2';
import type { ItemDaVendaV2, VendaV2 } from '../dominio/vendaV2';

const inteiro = (v: number): number => (Number.isFinite(v) ? Math.round(v) : 0);
const textoOuNulo = (v: string | null): string | null => v || null;

export function edicaoV2ParaVendaV2(
  atual: VendaV2,
  edicao: EdicaoDaVendaV2,
  destino: {
    readonly origemId: string;
    readonly origemNome: string;
    readonly depositoId: string;
    readonly depositoNome: string;
  },
): VendaV2 {
  const { calculo } = edicao;
  const itens: ItemDaVendaV2[] = calculo.itens.map((i) => ({
    ...i,
    varianteId: i.varianteId || i.produtoId,
    produtoVersao: typeof i.produtoVersao === 'number' ? i.produtoVersao : 1,
    tipoProduto: i.tipoProduto || 'simples',
    categoriaId: textoOuNulo(i.categoriaId),
    categoriaNome: textoOuNulo(i.categoriaNome),
    colecaoId: textoOuNulo(i.colecaoId),
    colecaoNome: textoOuNulo(i.colecaoNome),
    unidade: i.unidade || 'un',
    quantidade: Math.max(1, Number.isFinite(i.quantidade) ? i.quantidade : 1),
    precoTabelaCentavos: inteiro(i.precoTabelaCentavos),
    precoUnitarioCentavos: inteiro(i.precoUnitarioCentavos),
    origemPreco: normalizarOrigemPrecoV2(i.origemPreco),
    subtotalCentavos: inteiro(i.subtotalCentavos),
    descontoAlocadoCentavos: inteiro(i.descontoAlocadoCentavos),
    totalCentavos: inteiro(i.totalCentavos),
  }));

  const totalCentavos = inteiro(calculo.totalCentavos);
  const forma = edicao.formaPagamento || atual.pagamentos[0]?.forma || 'pix';
  const categoriasUnicas = [...new Set(itens.map((i) => i.categoriaId).filter((x): x is string => x !== null))].sort();
  const colecoesUnicas = [...new Set(itens.map((i) => i.colecaoId).filter((x): x is string => x !== null))].sort();

  const dadosPagamento = atual.pagamentos[0];
  const pagamento = dadosPagamento
    ? { ...dadosPagamento, forma, valorCentavos: totalCentavos }
    : { forma, valorCentavos: totalCentavos, parcelas: 1, transacao: null };

  // A origem trocou sem a tela mandar o contexto novo: a regra da origem antiga não vale mais (F11-T04, AF-05).
  const contexto =
    edicao.contextoPreco ??
    (destino.origemId !== atual.origemId && atual.contextoPreco ? { ...atual.contextoPreco, regra: null } : undefined);

  return {
    ...atual,
    origemId: destino.origemId,
    origemNome: destino.origemNome.slice(0, 200),
    depositoId: destino.depositoId,
    depositoNome: destino.depositoNome.slice(0, 200),
    observacoes: edicao.observacoes.slice(0, 2000),
    descontosDesligados: [...edicao.descontosDesligados],
    pagamentos: [pagamento],
    itens,
    ajustes: calculo.ajustes.map((a) => ({
      ...a,
      baseCentavos: inteiro(a.baseCentavos),
      valorCentavos: inteiro(a.valorCentavos),
    })),
    comissoes: calculo.comissoes.map((c) => ({
      ...c,
      baseCentavos: inteiro(c.baseCentavos),
      valorCentavos: inteiro(c.valorCentavos),
    })),
    subtotalCentavos: inteiro(calculo.subtotalCentavos),
    descontoCentavos: inteiro(calculo.descontoCentavos),
    totalCentavos,
    taxaCentavos: inteiro(calculo.taxaCentavos),
    comissaoCentavos: inteiro(calculo.comissaoCentavos),
    liquidoCentavos: inteiro(calculo.liquidoCentavos),
    itensQtd: itens.reduce((s, i) => s + i.quantidade, 0),
    categoriaIds: categoriasUnicas,
    colecaoIds: colecoesUnicas,
    semCategoria: itens.some((i) => i.categoriaId === null),
    semColecao: itens.some((i) => i.colecaoId === null),
    ...(contexto !== undefined ? { contextoPreco: contexto } : {}),
  };
}
