// Conferência das vendas migradas, uma a uma (F6-T04; M012; plano §6.3): cada venda v2 legada precisa ter os mesmos
// totais da venda da raiz e os mesmos que o `checkout@1` calcula para ela, como no golden master (F2-T09, R-0051).
import { configDePagamentosDeLegado } from '@modulos/pagamentos/publico/dominio';
import { regraDeLegado } from '@modulos/precificacao/publico/dominio';
import { promocaoDeLegado } from '@modulos/promocoes/publico/dominio';
import { calcularCheckoutV1, type CampoDeDesconto, type ItemDoCarrinho } from '@modulos/vendas/publico/dominio';
import { bpDePercentual, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
import { idDeReferencia } from './comuns';
import type { ContextoDaMigracao, DocDaRaiz } from './contexto';
import type { Documento } from './valores';
import { reais } from './vendaLegada';

export interface DiferencaDeVenda {
  readonly venda: string;
  readonly campo: string;
  readonly esperado: number;
  readonly obtido: unknown;
}

const TOTAIS = [
  ['subtotalCentavos', 'subtotal'],
  ['descontoCentavos', 'desconto'],
  ['totalCentavos', 'valorTotal'],
  ['taxaCentavos', 'taxaPagamento'],
  ['comissaoCentavos', 'comissao'],
] as const;

const ajusteDoInput = (tipo: unknown, valor: unknown): Ajuste =>
  tipo === 'pct'
    ? { modo: 'percentual', bp: bpDePercentual(Number(valor) || 0) }
    : { modo: 'valor', centavos: reais(valor) as Centavos };

/** Os totais que o `checkout@1` calcula para a venda da raiz (o mesmo cálculo do golden master). */
export function recalcularComCheckoutV1(
  v: Documento,
  regras: ReadonlyMap<string, ReturnType<typeof regraDeLegado>>,
  promocoes: readonly ReturnType<typeof promocaoDeLegado>[],
) {
  const regra = typeof v['regraPrecoId'] === 'string' ? (regras.get(v['regraPrecoId']) ?? null) : null;
  const itens: ItemDoCarrinho[] = ((v['itens'] as Documento[] | undefined) ?? []).map((i) => ({
    produtoId: String(i['produtoId'] ?? ''),
    nome: String(i['nome'] ?? ''),
    quantidade: Number(i['quantidade']),
    preco: {
      precoUnitarioCentavos: reais(i['precoUnitario']) as Centavos,
      precoTabelaCentavos: reais(i['precoOriginal'] ?? i['precoUnitario']) as Centavos,
      origemPreco: 'TABELA',
      regraId: null,
      regraNome: null,
    },
    precoCustoCentavos: reais(i['precoCusto']) as Centavos,
    categoriaId: idDeReferencia(i['categoriaId']),
    colecaoId: idDeReferencia(i['colecaoId']),
  }));
  const aud = v['auditoriaDesconto'] as Documento | undefined;
  const entrada = aud?.['inputInformado'] as Documento | undefined;
  const editado = aud ? Boolean(aud['foiEditadoManualmente']) : Number(v['desconto']) > 0;
  const campo: CampoDeDesconto = {
    entrada: aud ? ajusteDoInput(entrada?.['tipo'], entrada?.['valor']) : ajusteDoInput('val', v['desconto']),
    editado,
    automaticoAnterior: 0 as Centavos,
    modo: aud?.['natureza'] === 'REGRA_ORIGEM' ? 'REGRA_ORIGEM' : editado ? 'MANUAL' : 'AUTO',
  };
  const forma = String(v['formaPagamento'] || 'pix');
  const taxa = v['taxaPagamentoConfig'] as Documento | null | undefined;
  const desc = aud?.['descontoFormaPagamento'] as Documento | null | undefined;
  const desligado = { ativo: false, tipo: 'pct', valor: 0 };
  const pagamentos = configDePagamentosDeLegado({
    [forma]: {
      taxa: taxa ? { ativo: true, tipo: taxa['tipo'], valor: taxa['valor'] } : desligado,
      desconto: desc ? { ativo: true, tipo: desc['tipo'], valor: desc['valorConfigurado'] } : desligado,
    },
  });
  const origemId = (typeof v['origemId'] === 'string' && v['origemId']) || String(v['eventoId'] ?? '') || null;
  return calcularCheckoutV1(itens, { origemId, regra, promocoes, pagamentos, formaId: forma }, campo);
}

/**
 * Confere as vendas v2 gravadas com as da raiz: os totais iguais aos gravados na raiz e aos do `checkout@1`, o
 * líquido, o pagamento e as somas da venda (itens, ajustes e alocação). Vazio = todas iguais.
 */
export function conferirVendasMigradas(
  ctx: ContextoDaMigracao,
  vendasV2: ReadonlyMap<string, Documento>,
): { conferidas: number; diferencas: DiferencaDeVenda[] } {
  const regras = new Map(ctx.docs('loja/RegrasPreco').map((r) => [r.id, regraDeLegado({ ...r.dados, id: r.id })]));
  const promocoes = ctx.docs('empresa/Promocoes').map((p) => promocaoDeLegado({ ...p.dados, id: p.id }));
  const diferencas: DiferencaDeVenda[] = [];
  let conferidas = 0;
  for (const { id, dados: v } of ctx.docs('loja/Vendas') as readonly DocDaRaiz[]) {
    const v2 = vendasV2.get(id);
    if (!v2) {
      diferencas.push({ venda: id, campo: '(venda)', esperado: 1, obtido: 'ausente na empresa' });
      continue;
    }
    conferidas++;
    const comparar = (campo: string, esperado: number, obtido: unknown) => {
      if (esperado !== obtido) diferencas.push({ venda: id, campo, esperado, obtido });
    };
    const r = recalcularComCheckoutV1(v, regras, promocoes);
    const doMotor: Record<string, number> = {
      subtotalCentavos: r.subtotalCentavos,
      descontoCentavos: r.descontoCentavos,
      totalCentavos: r.totalCentavos,
      taxaCentavos: r.taxaCentavos,
      comissaoCentavos: r.comissaoCentavos,
    };
    for (const [v2Campo, v1Campo] of TOTAIS) {
      comparar(`${v2Campo} (raiz)`, reais(v[v1Campo]), v2[v2Campo]);
      comparar(`${v2Campo} (checkout@1)`, doMotor[v2Campo] ?? 0, v2[v2Campo]);
    }
    if (v['valorLiquido'] !== undefined)
      comparar('liquidoCentavos (raiz)', reais(v['valorLiquido']), v2['liquidoCentavos']);
    comparar('liquidoCentavos (checkout@1)', r.liquidoCentavos, v2['liquidoCentavos']);
    const itens = (v2['itens'] as Documento[] | undefined) ?? [];
    const soma = (lista: Documento[] | undefined, campo: string) =>
      (lista ?? []).reduce((t, x) => t + Number(x[campo] ?? 0), 0);
    comparar('Σ itens.subtotal', Number(v2['subtotalCentavos']), soma(itens, 'subtotalCentavos'));
    comparar('Σ ajustes.valor', Number(v2['descontoCentavos']), soma(v2['ajustes'] as Documento[], 'valorCentavos'));
    comparar('Σ itens.descontoAlocado', Number(v2['descontoCentavos']), soma(itens, 'descontoAlocadoCentavos'));
    comparar('Σ pagamentos.valor', Number(v2['totalCentavos']), soma(v2['pagamentos'] as Documento[], 'valorCentavos'));
  }
  return { conferidas, diferencas };
}
