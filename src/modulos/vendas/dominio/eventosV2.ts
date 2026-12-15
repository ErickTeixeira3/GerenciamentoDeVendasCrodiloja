// Os eventos da venda a partir da venda v2 (F6-T02.e; D-69): os mesmos eventos e os mesmos dados da versão 1
// (`eventos.ts`, em reais), para que os assinantes de hoje recebam o mesmo que recebiam do registro, da edição e do
// cancelamento v1. A natureza do desconto sai dos `ajustes` da venda, pela regra que a tela de hoje usa
// (`naturezaDoDescontoV1` do `checkout@1`).
import { reaisDeCentavos, type Centavos } from '@plataforma/dominio/dinheiro';
import type { NaturezaDoDesconto } from './checkout/checkoutV1';
import { vendaEditadaDeV1, type VendaEditadaV1, type VendaRegistradaV1 } from './eventos';
import type { VendaV2 } from './vendaV2';

const reais = (centavos: number): number => reaisDeCentavos(centavos as Centavos);

/**
 * A natureza do desconto da venda pelos ajustes gravados: sem desconto, `NENHUM`; com o da regra, `REGRA_ORIGEM`;
 * manual (ou sem nenhum automático), `MANUAL`; promoções e forma, `COMBINADO`; senão, o automático que houver.
 */
export function naturezaDosAjustesV2(
  ajustes: readonly { readonly tipo?: unknown }[],
  descontoCentavos: number,
): NaturezaDoDesconto {
  if (descontoCentavos <= 0) return 'NENHUM';
  const tem = (tipo: string) => ajustes.some((a) => a.tipo === tipo);
  if (tem('DESCONTO_REGRA')) return 'REGRA_ORIGEM';
  const promocoes = tem('PROMOCAO');
  const forma = tem('FORMA_PAGAMENTO');
  if (tem('MANUAL') || !(promocoes || forma)) return 'MANUAL';
  if (promocoes && forma) return 'COMBINADO';
  return promocoes ? 'PROMOCAO_AUTOMATICA' : 'FORMA_PAGAMENTO';
}

/** A forma de pagamento da venda (D-55: uma só). */
export const formaDaVendaV2 = (venda: Pick<VendaV2, 'pagamentos'>): string => venda.pagamentos[0]?.forma ?? '';

/** Os dados do `VendaRegistrada` (versão 1) a partir da venda v2. */
export const vendaRegistradaDeV2 = (venda: VendaV2): VendaRegistradaV1 => ({
  valorTotal: reais(venda.totalCentavos),
  subtotal: reais(venda.subtotalCentavos),
  desconto: reais(venda.descontoCentavos),
  naturezaDesconto: naturezaDosAjustesV2(venda.ajustes, venda.descontoCentavos),
  formaPagamento: formaDaVendaV2(venda),
  eventoNome: venda.origemNome,
});

/** O que a edição compara (o `updateSale` de hoje), no formato v1. */
const comparavelV1 = (venda: VendaV2) => ({
  valorTotal: reais(venda.totalCentavos),
  desconto: reais(venda.descontoCentavos),
  formaPagamento: formaDaVendaV2(venda),
  eventoNome: venda.origemNome,
  itens: venda.itens.map((i) => ({
    quantidade: i.quantidade,
    nome: i.nome,
    precoUnitario: reais(i.precoUnitarioCentavos),
  })),
});

/** Os dados do `VendaEditada` (versão 1): o que mudou entre as duas versões da venda. */
export const vendaEditadaDeV2 = (anterior: VendaV2, nova: VendaV2): VendaEditadaV1 =>
  vendaEditadaDeV1(comparavelV1(anterior), comparavelV1(nova));
