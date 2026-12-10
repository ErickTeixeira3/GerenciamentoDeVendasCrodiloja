// Eventos da venda (F3-T10; D-69). Versão 1: os dados e os textos do histórico de hoje (createSale, updateSale e
// deleteSale), com os valores em reais e vírgula ("R$ 12,50"; lista "baixa" do diagnóstico, §5.3).
import { definirEvento, type EventoDeDominio } from '@plataforma/dominio/eventos';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';

export interface VendaRegistradaV1 {
  readonly valorTotal: number;
  readonly subtotal: number;
  readonly desconto: number;
  readonly naturezaDesconto: string;
  readonly formaPagamento: string;
  readonly eventoNome: string;
}

/** Os dados do evento a partir do documento da venda, como o `createSale` de hoje os registrava. */
export function vendaRegistradaDeV1(venda: Readonly<Record<string, unknown>>): VendaRegistradaV1 {
  const valorTotal = Number(venda['valorTotal'] || 0);
  const desconto = Number(venda['desconto'] || 0);
  const auditoria = venda['auditoriaDesconto'] as { readonly natureza?: unknown } | null | undefined;
  return {
    valorTotal,
    subtotal: Number(venda['subtotal'] || valorTotal),
    desconto,
    naturezaDesconto: String(auditoria?.natureza || (desconto > 0 ? 'NAO_ESPECIFICADO' : 'NENHUM')),
    formaPagamento: String(venda['formaPagamento'] || 'pix'),
    eventoNome: String(venda['eventoNome'] || ''),
  };
}

export const VENDA_REGISTRADA = definirEvento<'VendaRegistrada', VendaRegistradaV1>({
  tipo: 'VendaRegistrada',
  versao: 1,
  dono: 'vendas',
  auditoriaV1: (d) => ({
    acao: 'CRIACAO',
    detalhes:
      `Venda criada no PDV (Total: ${formatarReaisV1(d.valorTotal)}` +
      `${d.desconto > 0 ? ` | Desc: ${formatarReaisV1(d.desconto)} [${d.naturezaDesconto}]` : ''})`,
    alteracoes: { ...d },
  }),
});

interface DePara<T> {
  readonly de: T;
  readonly para: T;
}

/** O que mudou na venda, como o `updateSale` registra hoje; os itens, em texto ("2x Brinco (R$12.50)"). */
export interface VendaEditadaV1 {
  readonly valorTotal?: DePara<number>;
  readonly desconto?: DePara<number>;
  readonly formaPagamento?: DePara<string>;
  readonly eventoNome?: DePara<string>;
  readonly itens?: DePara<string>;
}

export const VENDA_EDITADA = definirEvento<'VendaEditada', VendaEditadaV1>({
  tipo: 'VendaEditada',
  versao: 1,
  dono: 'vendas',
  auditoriaV1: (d) => {
    const resumo = [
      d.valorTotal && `total: ${formatarReaisV1(d.valorTotal.de)} -> ${formatarReaisV1(d.valorTotal.para)}`,
      d.desconto && `desconto: ${formatarReaisV1(d.desconto.de)} -> ${formatarReaisV1(d.desconto.para)}`,
      d.formaPagamento && `pagamento: ${d.formaPagamento.de} -> ${d.formaPagamento.para}`,
      d.eventoNome && `origem: ${d.eventoNome.de} -> ${d.eventoNome.para}`,
      d.itens && 'itens alterados',
    ].filter(Boolean);
    return {
      acao: 'EDICAO',
      detalhes: resumo.length > 0 ? `Venda editada (${resumo.join(' | ')})` : 'Venda editada',
      alteracoes: { ...d },
    };
  },
});

export const VENDA_CANCELADA = definirEvento<'VendaCancelada', Record<string, never>>({
  tipo: 'VendaCancelada',
  versao: 1,
  dono: 'vendas',
  auditoriaV1: () => ({
    acao: 'CANCELAMENTO',
    detalhes: 'Venda cancelada/excluída em tela (estoque estornado, registro mantido no banco)',
  }),
});

export type EventoDaVendaV1 =
  | EventoDeDominio<'VendaRegistrada', VendaRegistradaV1>
  | EventoDeDominio<'VendaEditada', VendaEditadaV1>
  | EventoDeDominio<'VendaCancelada', Record<string, never>>;

export const EVENTOS_DE_VENDAS = [VENDA_REGISTRADA, VENDA_EDITADA, VENDA_CANCELADA] as const;
