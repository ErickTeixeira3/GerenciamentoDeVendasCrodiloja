// Mapper v1 das vendas (F3-T02; D-64; PDVVEN-25). Lê o formato gravado hoje: valores em reais, `eventoId` antigo
// ao lado de `origemId`, cancelamento como `cancelada`/`excluido` e `criadoEm` como hora do registro. A gravação no
// mesmo formato fica com os casos de uso (F3-T04), e a M012 reaproveita esta leitura.
import * as z from 'zod/mini';

import { centavosDeReais } from '@plataforma/dominio/dinheiro';
import { dataV1, idDeReferenciaV1, LISTA_V1, lerV1, NUMERO_V1, TEXTO_V1, type DocumentoV1 } from '@plataforma/infra/v1';
import type { ItemDaVendaGravada, VendaGravada } from '../dominio/venda';

export const ESQUEMA_ITEM_V1 = z.looseObject({
  produtoId: TEXTO_V1,
  nome: TEXTO_V1,
  quantidade: NUMERO_V1,
  precoUnitario: NUMERO_V1,
  subtotal: z.optional(z.unknown()),
  categoriaId: z.optional(z.unknown()),
  colecaoId: z.optional(z.unknown()),
});

export const ESQUEMA_VENDA_V1 = z.looseObject({
  cancelada: z.optional(z.unknown()),
  excluido: z.optional(z.unknown()),
  versao: z.catch(z.number(), 0),
  criadoEm: z.optional(z.unknown()),
  origemId: TEXTO_V1,
  eventoId: TEXTO_V1,
  origemNome: TEXTO_V1,
  eventoNome: TEXTO_V1,
  depositoId: TEXTO_V1,
  depositoNome: TEXTO_V1,
  formaPagamento: TEXTO_V1,
  itens: LISTA_V1,
  subtotal: z.optional(z.unknown()),
  desconto: NUMERO_V1,
  valorTotal: NUMERO_V1,
  observacoes: TEXTO_V1,
});

function itemDeV1(dados: unknown): ItemDaVendaGravada {
  const i = lerV1(ESQUEMA_ITEM_V1, dados);
  const subtotal = i.subtotal === undefined ? i.precoUnitario * i.quantidade : Number(i.subtotal) || 0;
  return {
    produtoId: i.produtoId,
    nome: i.nome,
    quantidade: i.quantidade,
    precoUnitarioCentavos: centavosDeReais(i.precoUnitario),
    subtotalCentavos: centavosDeReais(subtotal),
    categoriaId: idDeReferenciaV1(i.categoriaId) || null,
    colecaoId: idDeReferenciaV1(i.colecaoId) || null,
  };
}

/** A venda está cancelada? (`cancelada` ou `excluido`, como o cancelamento de hoje grava; M1). */
export const vendaCanceladaV1 = (dados: DocumentoV1): boolean => Boolean(dados['cancelada'] || dados['excluido']);

export function vendaDeV1(id: string, dados: unknown): VendaGravada {
  const v = lerV1(ESQUEMA_VENDA_V1, dados);
  const itens = v.itens.map(itemDeV1);
  const subtotal =
    v.subtotal === undefined
      ? itens.reduce((s, i) => s + i.subtotalCentavos, 0)
      : centavosDeReais(Number(v.subtotal) || 0);
  return {
    id,
    status: vendaCanceladaV1(v) ? 'cancelada' : 'ativa',
    versao: v.versao,
    registradaEm: dataV1(v.criadoEm),
    origemId: v.origemId || v.eventoId || null,
    origemNome: v.origemNome || v.eventoNome,
    depositoId: v.depositoId || null,
    depositoNome: v.depositoNome,
    formaPagamento: v.formaPagamento,
    itens,
    subtotalCentavos: subtotal as VendaGravada['subtotalCentavos'],
    descontoCentavos: centavosDeReais(v.desconto),
    totalCentavos: centavosDeReais(v.valorTotal),
    observacoes: v.observacoes,
  };
}
