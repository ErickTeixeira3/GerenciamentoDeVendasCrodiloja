// Venda v1 da raiz → venda v2 legada (F6-T04; M012; plano §5.2 "Venda v2"; D-13, D-29, D-36, D-43, D-55, D-75;
// R-0012). A conversão do conteúdo (itens, ajustes, comissões, totais, estoque aplicado) é a do módulo de vendas
// (`vendaDaTelaV1.ts`, F6-T02.e), a mesma que o app usa: aqui fica só o que é da migração (metadados migrados,
// instantes do REST, referências v1, vendedor pelo e-mail, `legado: true` e o custo em `VendasCustos`).
import { codigoCurto } from '@plataforma/dominio/ids';
import {
  conteudoDaTelaV1,
  reaisParaCentavos,
  type ContagensDaConversao,
  type ReferenciasDaTela,
} from '@modulos/vendas/infra/vendaDaTelaV1';
import { ATOR_DA_MIGRACAO, ehInstante, idDeReferencia, metadadosMigrados, textoV1 } from './comuns';
import type { ContextoDaMigracao, DocDaRaiz } from './contexto';
import type { Documento, Instante } from './valores';

export {
  alocarPeloMaiorResto,
  chaveDoAjuste,
  TIPO_LEGADO,
  reaisParaCentavos as reais,
} from '@modulos/vendas/infra/vendaDaTelaV1';

export interface Referencias extends ReferenciasDaTela {
  readonly depositos: ReadonlyMap<string, string>;
  readonly padraoId: string | null;
}

export interface Contadores extends ContagensDaConversao {
  depositoPadrao: number;
  vendedorDesconhecido: number;
}

/** A venda v2 legada (`legado: true`) e o custo dela (`VendasCustos`), a partir da venda da raiz. */
export function vendaV2(
  ctx: ContextoDaMigracao,
  v: DocDaRaiz,
  refs: Referencias,
  c: Contadores,
): { venda: Documento; custo: Documento } | { erro: string } {
  const d = v.dados;
  const origemId = textoV1(d['origemId'], d['eventoId']);
  if (!origemId) return { erro: `Venda ${v.id} sem origem.` };
  let depositoId = idDeReferencia(d['depositoId']);
  if (!depositoId) {
    depositoId = refs.padraoId;
    c.depositoPadrao++;
  }
  if (!depositoId) return { erro: `Venda ${v.id} sem depósito e sem depósito padrão.` };
  const vendedorUid = ctx.uidDe(d['criadoPorUid']) ?? ctx.uidDe(d['criadoPor']);
  if (!vendedorUid) c.vendedorDesconhecido++;
  const cancelada = Boolean(d['cancelada'] || d['excluido']);
  const conteudo = conteudoDaTelaV1(d, {
    origemId,
    depositoId,
    cancelada,
    referencias: refs,
    idDe: idDeReferencia,
    contagens: c,
  });
  const linhas = conteudo.itens;
  const registradaEm: Instante = ehInstante(d['criadoEm']) ? d['criadoEm'] : ctx.raiz.lidaEm;
  const meta = metadadosMigrados(ctx, d);

  const venda: Documento = {
    ...meta,
    codigo: codigoCurto(v.id),
    status: cancelada ? 'cancelada' : 'ativa',
    registradaEm,
    vendedorUid: vendedorUid ?? ATOR_DA_MIGRACAO,
    vendedorNome: (vendedorUid ? (ctx.nomeDaConta(vendedorUid) ?? '') : '').slice(0, 200),
    appVersao: null,
    versaoMotor: 'checkout@1',
    canal: 'pdv',
    origemId,
    origemNome: textoV1(d['origemNome'], d['eventoNome']).slice(0, 200),
    edicaoId: null,
    depositoId,
    depositoNome: (textoV1(d['depositoNome']) || refs.depositos.get(depositoId) || '').slice(0, 200),
    caixaId: null,
    pagamentos: conteudo.pagamentos,
    contextoPreco: null,
    descontosDesligados: [],
    clienteId: null,
    documentoFiscal: null,
    itens: linhas,
    ajustes: conteudo.ajustes,
    comissoes: conteudo.comissoes,
    subtotalCentavos: conteudo.subtotalCentavos,
    descontoCentavos: conteudo.descontoCentavos,
    totalCentavos: conteudo.totalCentavos,
    taxaCentavos: conteudo.taxaCentavos,
    comissaoCentavos: conteudo.comissaoCentavos,
    liquidoCentavos: conteudo.liquidoCentavos,
    itensQtd: conteudo.itensQtd,
    estoqueAplicado: conteudo.estoqueAplicado,
    categoriaIds: conteudo.categoriaIds,
    colecaoIds: conteudo.colecaoIds,
    semCategoria: conteudo.semCategoria,
    semColecao: conteudo.semColecao,
    observacoes: conteudo.observacoes,
    cancelamento: cancelada
      ? {
          em: [d['excluidoEm'], d['atualizadoEm'], registradaEm].find(ehInstante) ?? registradaEm,
          porUid:
            ctx.uidDe(d['excluidoPorUid']) ??
            ctx.uidDe(d['excluidoPor']) ??
            ctx.uidDe(d['atualizadoPor']) ??
            ATOR_DA_MIGRACAO,
          motivo: textoV1(d['motivoCancelamento']).slice(0, 500),
        }
      : null,
    legado: true,
  };
  const itensV1 = (d['itens'] as Documento[] | undefined) ?? [];
  const custoItens = itensV1.map((i, n) => ({
    produtoId: linhas[n]?.produtoId ?? '',
    varianteId: linhas[n]?.varianteId ?? '',
    custoUnitarioCentavos: Math.max(0, reaisParaCentavos(i['precoCusto'])),
  }));
  const custo: Documento = {
    uid: ATOR_DA_MIGRACAO,
    em: ctx.raiz.lidaEm,
    schemaVersao: 2,
    itens: custoItens,
    custoCentavos: custoItens.reduce((t, i, n) => t + i.custoUnitarioCentavos * (linhas[n]?.quantidade ?? 0), 0),
  };
  return { venda, custo };
}
