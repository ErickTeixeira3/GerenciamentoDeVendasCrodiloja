// Venda v2 → formato v1 (o documento que o `vendaDoPdvV1`, a edição e o cancelamento da R4 gravam) (F6-T02.e,
// F7-T06; D-13, D-29, D-84). Usada pela reversão da virada (`../reversaoVendas.ts`, F6-T08), que monta as vendas que
// voltam para a raiz. Até a F13-T06 (AF-25), ficava no módulo de vendas (`src/modulos/vendas/infra/vendaParaTelaV1.ts`),
// porque o histórico também recebia a venda neste formato; desde então o histórico lê a `VendaListada`
// (`src/modulos/vendas/infra/vendaDoHistorico.ts`), e a conversão ficou só com a reversão. Funções puras sobre o
// documento gravado; o custo do item vem de quem chama (`D-29`).
import { naturezaDosAjustesV2 } from '@modulos/vendas/dominio/eventosV2';
import { listaGravada, textoGravado } from '@modulos/vendas/infra/documentoGravado';
import type { CustoDoItem } from '@modulos/vendas/infra/vendaDoHistorico';

type Documento = Readonly<Record<string, unknown>>;

export const reaisDeCentavosGravados = (centavos: unknown): number => (Number(centavos) || 0) / 100;

/** `origemPreco` v2 → v1 (o inverso do da M012; `precificacao/dominio/legado.ts` da R4). */
const ORIGEM_DO_PRECO_V1: Readonly<Record<string, string>> = {
  TABELA: 'TABELA_PADRAO',
  REGRA_PRODUTO: 'REGRA_ORIGEM_PRODUTO',
  REGRA_COLECAO: 'REGRA_ORIGEM_COLECAO',
  REGRA_CATEGORIA: 'REGRA_ORIGEM_CATEGORIA',
  MANUAL: 'EDICAO_MANUAL',
};

/** `Ajuste` v2 gravado → `{ tipo, valor }` da v1 (`pct` em %, `val` em reais); sem configuração, o valor aplicado. */
export function ajusteGravadoParaTelaV1(
  config: unknown,
  valorCentavos: number,
): { tipo: 'pct' | 'val'; valor: number } {
  const c = config as Documento | null;
  if (c?.['modo'] === 'percentual') return { tipo: 'pct', valor: (Number(c['bp']) || 0) / 100 };
  if (c?.['modo'] === 'valor') return { tipo: 'val', valor: reaisDeCentavosGravados(c['centavos']) };
  return { tipo: 'val', valor: reaisDeCentavosGravados(valorCentavos) };
}

const configurado = (config: unknown, valor: number) => {
  const { tipo, valor: v } = ajusteGravadoParaTelaV1(config, valor);
  return { tipo, valorConfigurado: v };
};

/** A `auditoriaDesconto` da v1 (`vendaDoPdvV1`) a partir dos `ajustes` da venda v2. */
export function auditoriaDoDescontoV1(v: Documento): Documento {
  const ajustes = listaGravada(v['ajustes']);
  const desconto = Number(v['descontoCentavos']) || 0;
  const de = (tipo: string) => ajustes.filter((a) => a['tipo'] === tipo);
  const manual = de('MANUAL')[0];
  const regra = de('DESCONTO_REGRA')[0];
  const forma = de('FORMA_PAGAMENTO')[0];
  const promocoes = de('PROMOCAO');
  const automatico = ajustes
    .filter((a) => a['automatico'] === true)
    .reduce((t, a) => t + Number(a['valorCentavos']), 0);
  const natureza = naturezaDosAjustesV2(ajustes, desconto);
  const entrada = manual ?? regra;
  return {
    valorTotalDesconto: reaisDeCentavosGravados(desconto),
    natureza,
    foiEditadoManualmente: natureza === 'MANUAL',
    valorCalculadoAutomatico: reaisDeCentavosGravados(automatico),
    inputInformado: entrada
      ? ajusteGravadoParaTelaV1(entrada['config'], Number(entrada['valorCentavos']))
      : { tipo: 'val', valor: 0 },
    promocoesAplicadas: promocoes.map((p) => ({
      id: textoGravado(p['refId']),
      nome: textoGravado(p['nome']),
      desconto: reaisDeCentavosGravados(p['valorCentavos']),
    })),
    descontoFormaPagamento: forma
      ? {
          forma: textoGravado(forma['refId']),
          ...configurado(forma['config'], Number(forma['valorCentavos'])),
          descontoCalculado: reaisDeCentavosGravados(forma['valorCentavos']),
        }
      : null,
    descontoRegraOrigem: regra
      ? {
          regraId: textoGravado(regra['refId']),
          origemNome: textoGravado(v['origemNome']),
          ...configurado(regra['config'], Number(regra['valorCentavos'])),
        }
      : null,
  };
}

/** Itens no formato v1 (`itemDaVendaV1`): preços em reais e `''` sem categoria ou coleção. */
export function itensParaTelaV1(v: Documento, custoDoItem: CustoDoItem): Documento[] {
  const regraId = ((v['contextoPreco'] as Documento | null)?.['regra'] as Documento | null)?.['id'] ?? null;
  return listaGravada(v['itens']).map((i) => {
    const origem = textoGravado(i['origemPreco']);
    return {
      produtoId: textoGravado(i['produtoId']),
      nome: textoGravado(i['nome']),
      precoUnitario: reaisDeCentavosGravados(i['precoUnitarioCentavos']),
      precoOriginal: reaisDeCentavosGravados(i['precoTabelaCentavos']),
      origemPreco: ORIGEM_DO_PRECO_V1[origem] ?? 'TABELA_PADRAO',
      regraPrecoId: origem.startsWith('REGRA_') ? (regraId as string | null) : null,
      regraPrecoNome: null,
      precoCusto: reaisDeCentavosGravados(custoDoItem(i)),
      categoriaId: textoGravado(i['categoriaId']),
      colecaoId: textoGravado(i['colecaoId']),
      quantidade: Number(i['quantidade']) || 0,
      subtotal: reaisDeCentavosGravados(i['subtotalCentavos']),
    };
  });
}

/** Os campos de conteúdo da venda v1 (os que a edição da R4 grava), a partir da v2. */
export function conteudoParaTelaV1(v: Documento, custoDoItem: CustoDoItem): Documento {
  const forma = textoGravado(listaGravada(v['pagamentos'])[0]?.['forma']);
  return {
    eventoId: textoGravado(v['origemId']),
    eventoNome: textoGravado(v['origemNome']),
    origemId: textoGravado(v['origemId']),
    origemNome: textoGravado(v['origemNome']),
    formaPagamento: forma,
    comissao: reaisDeCentavosGravados(v['comissaoCentavos']),
    taxaPagamento: reaisDeCentavosGravados(v['taxaCentavos']),
    valorLiquido: reaisDeCentavosGravados(v['liquidoCentavos']),
    itens: itensParaTelaV1(v, custoDoItem),
    subtotal: reaisDeCentavosGravados(v['subtotalCentavos']),
    desconto: reaisDeCentavosGravados(v['descontoCentavos']),
    valorTotal: reaisDeCentavosGravados(v['totalCentavos']),
    observacoes: textoGravado(v['observacoes']),
  };
}
