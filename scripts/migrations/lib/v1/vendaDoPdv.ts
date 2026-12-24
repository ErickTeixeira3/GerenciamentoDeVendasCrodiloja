// Venda do PDV no formato gravado na v1 a partir do `checkout@1` (F2-T10a; F13-T07: saiu do
// `src/modulos/vendas/dominio/checkout/vendaDoPdvV1.ts`, D-97, C). Reproduz o `salePayload` e a `auditoriaDesconto` de
// PDVView:509-615, com os valores em reais e os mesmos campos. Só os testes do formato v1 a usam (o diferencial do
// `checkout@1`); a reversão do corte remonta a venda v1 a partir da v2 (`reversaoVendas.ts`).
import { percentualDeBp, reaisDeCentavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import {
  subtotalDoItem,
  type CampoDeDesconto,
  type ItemDoCarrinho,
  type ResultadoDoCheckoutV1,
} from '@modulos/vendas/publico/dominio';
import { origemPrecoV1 } from './precificacao';

/** Ajuste do domínio → `{ tipo, valor }` gravado hoje (`pct` em %, `val` em reais). */
export const ajusteGravadoV1 = (ajuste: Ajuste): { tipo: 'pct' | 'val'; valor: number } =>
  ajuste.modo === 'percentual'
    ? { tipo: 'pct', valor: percentualDeBp(ajuste.bp) }
    : { tipo: 'val', valor: reaisDeCentavos(ajuste.centavos) };

const configurado = (ajuste: Ajuste) => {
  const { tipo, valor } = ajusteGravadoV1(ajuste);
  return { tipo, valorConfigurado: valor };
};

/** Linha do carrinho como o PDV grava em `itens` (e mostra): preços em reais e `''` sem categoria ou coleção. */
export function itemDaVendaV1(item: ItemDoCarrinho) {
  return {
    produtoId: item.produtoId,
    nome: item.nome,
    precoUnitario: reaisDeCentavos(item.preco.precoUnitarioCentavos),
    precoOriginal: reaisDeCentavos(item.preco.precoTabelaCentavos),
    origemPreco: origemPrecoV1(item.preco.origemPreco),
    regraPrecoId: item.preco.regraId,
    regraPrecoNome: item.preco.regraNome,
    precoCusto: reaisDeCentavos(item.precoCustoCentavos),
    categoriaId: item.categoriaId ?? '',
    colecaoId: item.colecaoId ?? '',
    quantidade: item.quantidade,
    subtotal: reaisDeCentavos(subtotalDoItem(item)),
  };
}

export interface DadosDaVendaDoPdvV1 {
  readonly origem: { readonly id: string; readonly nome: string };
  readonly deposito: { readonly depositoId: string | null; readonly depositoNome: string | null };
  readonly regra: RegraDePreco | null;
  readonly formaId: string;
  readonly observacoes: string;
  readonly criadoPor: string;
}

/** O documento que o PDV grava em `Vendas` hoje, com a auditoria do desconto. */
export function vendaDoPdvV1(
  itens: readonly ItemDoCarrinho[],
  campo: CampoDeDesconto,
  r: ResultadoDoCheckoutV1,
  dados: DadosDaVendaDoPdvV1,
) {
  const reais = reaisDeCentavos;
  const { origem, regra } = dados;
  const entrada = ajusteGravadoV1(campo.entrada);
  const auditoriaDesconto = {
    valorTotalDesconto: reais(r.descontoCentavos),
    natureza: r.natureza,
    foiEditadoManualmente: r.editadoManualmente,
    valorCalculadoAutomatico: reais(r.automaticoCentavos),
    inputInformado: entrada,
    promocoesAplicadas: r.promocoesAplicadas.map((p) => ({
      id: p.id,
      nome: p.nome,
      desconto: reais(p.descontoCentavos),
      qtdItens: p.quantidadeCasada,
    })),
    descontoFormaPagamento: r.ajusteDaForma
      ? { forma: dados.formaId, ...configurado(r.ajusteDaForma), descontoCalculado: reais(r.formaCentavos) }
      : null,
    descontoRegraOrigem: r.descontoDaRegra
      ? {
          regraId: r.descontoDaRegra.regraId,
          origemNome: regra?.origemNome || origem.nome,
          ...configurado(r.descontoDaRegra.ajuste),
        }
      : null,
  };
  return {
    eventoId: origem.id,
    eventoNome: origem.nome,
    origemId: origem.id,
    origemNome: origem.nome,
    depositoId: dados.deposito.depositoId,
    depositoNome: dados.deposito.depositoNome,
    regraPrecoId: regra?.id || null,
    comissao: reais(r.comissaoCentavos),
    taxaPagamento: reais(r.taxaCentavos),
    taxaPagamentoConfig: r.taxaDaForma ? ajusteGravadoV1(r.taxaDaForma) : null,
    valorLiquido: reais(r.liquidoCentavos),
    itens: itens.map(itemDaVendaV1),
    subtotal: reais(r.subtotalCentavos),
    desconto: reais(r.descontoCentavos),
    auditoriaDesconto,
    valorTotal: reais(r.totalCentavos),
    formaPagamento: dados.formaId,
    observacoes: dados.observacoes || '',
    criadoPor: dados.criadoPor || 'sistema',
  };
}
