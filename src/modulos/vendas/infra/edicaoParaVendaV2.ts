// Conversão da edição v2 da tela para `VendaV2` no repositório (F7-T04; §5.7, D-13, D-15). Mantido em módulo
// próprio para não inflar `repositoriosV2.ts`.
import type { Ajuste } from '@plataforma/dominio/dinheiro';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { DocumentoDaVendaV1 } from '../aplicacao/vendasV2';
import { normalizarOrigemPrecoV2 } from '../dominio/edicao/edicaoV2';
import type { AjusteDaVendaV2, ComissaoDaVendaV2, ItemDaVendaV2, VendaV2 } from '../dominio/vendaV2';
import { listaGravada, textoGravado } from './vendaParaTelaV1';

const numero = (v: unknown, padrao = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : padrao);

export function edicaoV2ParaVendaV2(
  atual: VendaV2,
  editada: DocumentoDaVendaV1,
  destino: {
    readonly origemId: string;
    readonly origemNome: string;
    readonly depositoId: string;
    readonly depositoNome: string;
  },
): VendaV2 {
  const itens: ItemDaVendaV2[] = listaGravada(editada['itens']).map((i) => ({
    produtoId: textoGravado(i['produtoId']),
    varianteId: textoGravado(i['varianteId']) || textoGravado(i['produtoId']),
    produtoVersao: typeof i['produtoVersao'] === 'number' ? i['produtoVersao'] : 1,
    tipoProduto: textoGravado(i['tipoProduto']) || 'simples',
    nome: textoGravado(i['nome']),
    varianteDescricao: textoGravado(i['varianteDescricao']),
    categoriaId: typeof i['categoriaId'] === 'string' && i['categoriaId'] ? i['categoriaId'] : null,
    categoriaNome: typeof i['categoriaNome'] === 'string' && i['categoriaNome'] ? i['categoriaNome'] : null,
    colecaoId: typeof i['colecaoId'] === 'string' && i['colecaoId'] ? i['colecaoId'] : null,
    colecaoNome: typeof i['colecaoNome'] === 'string' && i['colecaoNome'] ? i['colecaoNome'] : null,
    unidade: textoGravado(i['unidade']) || 'un',
    quantidade: Math.max(1, numero(i['quantidade'], 1)),
    precoTabelaCentavos: Math.round(numero(i['precoTabelaCentavos'])),
    precoUnitarioCentavos: Math.round(numero(i['precoUnitarioCentavos'])),
    origemPreco: textoGravado(i['origemPrecoV2']) || normalizarOrigemPrecoV2(i['origemPreco']),
    subtotalCentavos: Math.round(numero(i['subtotalCentavos'])),
    descontoAlocadoCentavos: Math.round(numero(i['descontoAlocadoCentavos'])),
    totalCentavos: Math.round(numero(i['totalCentavos'])),
  }));

  const ajustes: AjusteDaVendaV2[] = listaGravada(editada['ajustes']).map((a) => ({
    chave: textoGravado(a['chave']),
    tipo: textoGravado(a['tipo']),
    refId: typeof a['refId'] === 'string' ? a['refId'] : null,
    nome: textoGravado(a['nome']),
    config: (a['config'] as Ajuste | null) ?? null,
    baseCentavos: Math.round(numero(a['baseCentavos'])),
    valorCentavos: Math.round(numero(a['valorCentavos'])),
    automatico: a['automatico'] === true,
  }));

  const comissoes: ComissaoDaVendaV2[] = listaGravada(editada['comissoes']).map((c) => ({
    tipo: textoGravado(c['tipo']),
    refId: typeof c['refId'] === 'string' ? c['refId'] : null,
    beneficiarioUid: typeof c['beneficiarioUid'] === 'string' ? c['beneficiarioUid'] : null,
    config: (c['config'] as Ajuste | null) ?? null,
    baseCentavos: Math.round(numero(c['baseCentavos'])),
    valorCentavos: Math.round(numero(c['valorCentavos'])),
  }));

  const totalCentavos = Math.round(numero(editada['totalCentavos']));
  const forma = textoGravado(editada['formaPagamento']) || atual.pagamentos[0]?.forma || 'pix';
  const desligados = Array.isArray(editada['descontosDesligados'])
    ? (editada['descontosDesligados'] as unknown[]).filter((x): x is string => typeof x === 'string')
    : [...atual.descontosDesligados];

  const categoriasUnicas = [...new Set(itens.map((i) => i.categoriaId).filter((x): x is string => x !== null))].sort();
  const colecoesUnicas = [...new Set(itens.map((i) => i.colecaoId).filter((x): x is string => x !== null))].sort();

  const dadosPagamento = atual.pagamentos[0];
  const pagamento = dadosPagamento
    ? { ...dadosPagamento, forma, valorCentavos: totalCentavos }
    : { forma, valorCentavos: totalCentavos, parcelas: 1, transacao: null };

  // A origem trocou sem a tela mandar o contexto novo: a regra da origem antiga não vale mais (F11-T04, AF-05).
  const enviado = (editada['contextoPreco'] as Dados | null | undefined) ?? undefined;
  const contexto =
    enviado ??
    (destino.origemId !== atual.origemId && atual.contextoPreco ? { ...atual.contextoPreco, regra: null } : undefined);

  return {
    ...atual,
    origemId: destino.origemId,
    origemNome: destino.origemNome.slice(0, 200),
    depositoId: destino.depositoId,
    depositoNome: destino.depositoNome.slice(0, 200),
    observacoes: textoGravado(editada['observacoes']).slice(0, 2000),
    descontosDesligados: desligados,
    pagamentos: [pagamento],
    itens,
    ajustes,
    comissoes,
    subtotalCentavos: Math.round(numero(editada['subtotalCentavos'])),
    descontoCentavos: Math.round(numero(editada['descontoCentavos'])),
    totalCentavos,
    taxaCentavos: Math.round(numero(editada['taxaCentavos'])),
    comissaoCentavos: Math.round(numero(editada['comissaoCentavos'])),
    liquidoCentavos: Math.round(numero(editada['liquidoCentavos'])),
    itensQtd: itens.reduce((s, i) => s + i.quantidade, 0),
    categoriaIds: categoriasUnicas,
    colecaoIds: colecoesUnicas,
    semCategoria: itens.some((i) => i.categoriaId === null),
    semColecao: itens.some((i) => i.colecaoId === null),
    ...(contexto !== undefined ? { contextoPreco: contexto as unknown as VendaV2['contextoPreco'] } : {}),
  };
}
