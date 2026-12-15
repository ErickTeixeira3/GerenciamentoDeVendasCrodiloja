// Venda v1 da raiz → venda v2 legada (F6-T04; M012; plano §5.2 "Venda v2"; D-13, D-29, D-36, D-43, D-55, D-75;
// R-0012). Os valores gravados são mantidos como estão (D-13): nada é recalculado; os `ajustes` vêm da
// `auditoriaDesconto` e, sem ela, o desconto gravado vira um ajuste `LEGADO` com o mesmo valor (R-0012).
import { centavosDeReais } from '@plataforma/dominio/dinheiro';
import { ajusteDeLegado } from '@plataforma/dominio/dinheiroLegado';
import { codigoCurto } from '@plataforma/dominio/ids';
import { ATOR_DA_MIGRACAO, ehInstante, idDeReferencia, metadadosMigrados, textoV1 } from './comuns';
import type { ContextoDaMigracao, DocDaRaiz } from './contexto';
import type { Documento, Instante } from './valores';

/** Reais gravados (número ou texto) → centavos, como o `checkout@1` lê. */
export const reais = (v: unknown): number => centavosDeReais(Number(v) || 0);

/** `origemPreco` v1 → v2 (plano §5.2). Sem o campo (vendas mais antigas), `TABELA`. */
const ORIGEM_DO_PRECO: Readonly<Record<string, string>> = {
  TABELA_PADRAO: 'TABELA',
  REGRA_ORIGEM_PRODUTO: 'REGRA_PRODUTO',
  REGRA_ORIGEM_COLECAO: 'REGRA_COLECAO',
  REGRA_ORIGEM_CATEGORIA: 'REGRA_CATEGORIA',
  EDICAO_MANUAL: 'MANUAL',
};

/** Tipo do ajuste que guarda o desconto de uma venda antiga sem configuração conhecida (R-0012). */
export const TIPO_LEGADO = 'LEGADO';

/** Chaves dos ajustes (as de `descontosDesligados`, D-12): `promocao:{id}`, `forma:{id}`, `regra:{id}`, `manual`. */
export const chaveDoAjuste = (tipo: string, refId: string | null): string =>
  ({ PROMOCAO: `promocao:${refId}`, FORMA_PAGAMENTO: `forma:${refId}`, DESCONTO_REGRA: `regra:${refId}` })[tipo] ??
  tipo.toLowerCase();

/** Divide `total` entre as partes, proporcional a cada uma, pelo maior resto (plano §5.6). Soma exata. */
export function alocarPeloMaiorResto(total: number, partes: readonly number[]): number[] {
  const soma = partes.reduce((t, p) => t + p, 0);
  if (total <= 0 || soma <= 0) return partes.map(() => 0);
  const t = BigInt(total);
  const s = BigInt(soma);
  const base = partes.map((p) => Number((t * BigInt(p)) / s));
  let resto = total - base.reduce((x, b) => x + b, 0);
  const ordem = partes
    .map((p, i) => ({ i, r: (t * BigInt(p)) % s }))
    .sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1));
  for (const { i } of ordem) {
    if (resto <= 0) break;
    if ((base[i] ?? 0) < (partes[i] ?? 0)) {
      base[i] = (base[i] ?? 0) + 1;
      resto--;
    }
  }
  return base;
}

export interface Referencias {
  readonly categorias: ReadonlyMap<string, string>;
  readonly colecoes: ReadonlyMap<string, string>;
  readonly depositos: ReadonlyMap<string, string>;
  readonly padraoId: string | null;
}

export interface Contadores {
  depositoPadrao: number;
  vendedorDesconhecido: number;
  semAuditoria: number;
  ajusteReconstruidoComoLegado: number;
}

type Ajuste = Documento;

function ajustesDaVenda(
  d: Documento,
  subtotal: number,
  desconto: number,
  forma: string,
  origemId: string,
  c: Contadores,
): Ajuste[] {
  const ajuste = (
    tipo: string,
    refId: string | null,
    nome: string,
    config: Documento | null,
    base: number,
    valor: number,
    automatico: boolean,
  ): Ajuste => ({
    chave: chaveDoAjuste(tipo, refId),
    tipo,
    refId,
    nome: nome.slice(0, 200),
    config,
    baseCentavos: Math.max(0, base),
    valorCentavos: valor,
    automatico,
  });
  const legado = (): Ajuste[] =>
    desconto > 0 ? [ajuste(TIPO_LEGADO, null, 'Desconto (venda antiga)', null, subtotal, desconto, false)] : [];
  const aud = d['auditoriaDesconto'] as Documento | null | undefined;
  if (!aud) {
    if (desconto > 0) c.semAuditoria++;
    return legado();
  }
  if (desconto <= 0) return [];
  const configDe = (x: unknown): Documento | null => {
    const o = x as Documento | null | undefined;
    if (!o) return null;
    const a = ajusteDeLegado(o['tipo'], o['valorConfigurado'] ?? o['valor']);
    return a.modo === 'percentual' ? { modo: 'percentual', bp: a.bp } : { modo: 'valor', centavos: a.centavos };
  };
  const natureza = String(aud['natureza'] ?? '');
  let ajustes: Ajuste[];
  if (natureza === 'MANUAL' || aud['foiEditadoManualmente'] === true) {
    ajustes = [ajuste('MANUAL', null, 'Desconto manual', configDe(aud['inputInformado']), subtotal, desconto, false)];
  } else if (natureza === 'REGRA_ORIGEM') {
    ajustes = [
      ajuste(
        'DESCONTO_REGRA',
        origemId,
        'Desconto da regra da origem',
        configDe(aud['descontoRegraOrigem']),
        subtotal,
        desconto,
        false,
      ),
    ];
  } else {
    ajustes = [];
    let base = subtotal;
    for (const p of (aud['promocoesAplicadas'] as Documento[] | undefined) ?? []) {
      const valor = reais(p['desconto']);
      ajustes.push(
        ajuste('PROMOCAO', idDeReferencia(p['id']), textoV1(p['nome']) || 'Promoção', null, base, valor, true),
      );
      base -= valor;
    }
    const fp = aud['descontoFormaPagamento'] as Documento | null | undefined;
    if (fp)
      ajustes.push(
        ajuste('FORMA_PAGAMENTO', forma, `Desconto ${forma}`, configDe(fp), base, reais(fp['descontoCalculado']), true),
      );
  }
  if (ajustes.reduce((t, a) => t + Number(a['valorCentavos']), 0) !== desconto) {
    c.ajusteReconstruidoComoLegado++;
    return legado();
  }
  return ajustes;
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
  const forma = textoV1(d['formaPagamento']) || 'pix';

  const itensV1 = (d['itens'] as Documento[] | undefined) ?? [];
  const linhas = itensV1.map((i) => {
    const quantidade = Number(i['quantidade']) || 0;
    const preco = reais(i['precoUnitario']);
    const categoriaId = idDeReferencia(i['categoriaId']);
    const colecaoId = idDeReferencia(i['colecaoId']);
    const produtoId = idDeReferencia(i['produtoId']) ?? '';
    return {
      produtoId,
      varianteId: produtoId,
      produtoVersao: null,
      tipoProduto: 'simples',
      nome: textoV1(i['nome']).slice(0, 200),
      varianteDescricao: '',
      categoriaId,
      categoriaNome: categoriaId ? (refs.categorias.get(categoriaId) ?? null) : null,
      colecaoId,
      colecaoNome: colecaoId ? (refs.colecoes.get(colecaoId) ?? null) : null,
      unidade: 'un',
      quantidade,
      precoTabelaCentavos: reais(i['precoOriginal'] ?? i['precoUnitario']),
      precoUnitarioCentavos: preco,
      origemPreco: ORIGEM_DO_PRECO[String(i['origemPreco'] ?? '')] ?? 'TABELA',
      subtotalCentavos: i['subtotal'] === undefined ? preco * quantidade : reais(i['subtotal']),
      descontoAlocadoCentavos: 0,
      totalCentavos: 0,
    };
  });
  const subtotal =
    d['subtotal'] === undefined ? linhas.reduce((t, l) => t + l.subtotalCentavos, 0) : reais(d['subtotal']);
  const desconto = reais(d['desconto']);
  const total = reais(d['valorTotal']);
  const taxa = reais(d['taxaPagamento']);
  const comissao = reais(d['comissao']);
  const alocado = alocarPeloMaiorResto(
    desconto,
    linhas.map((l) => l.subtotalCentavos),
  );
  linhas.forEach((l, n) => {
    l.descontoAlocadoCentavos = alocado[n] ?? 0;
    l.totalCentavos = l.subtotalCentavos - l.descontoAlocadoCentavos;
  });
  const porVariante = new Map<string, number>();
  if (!cancelada)
    for (const l of linhas) porVariante.set(l.varianteId, (porVariante.get(l.varianteId) ?? 0) + l.quantidade);
  const registradaEm: Instante = ehInstante(d['criadoEm']) ? d['criadoEm'] : ctx.raiz.lidaEm;
  const meta = metadadosMigrados(ctx, d);
  const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => Boolean(x)))];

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
    pagamentos: [{ forma, valorCentavos: total, parcelas: 1, transacao: null }],
    contextoPreco: null,
    descontosDesligados: [],
    clienteId: null,
    documentoFiscal: null,
    itens: linhas,
    ajustes: ajustesDaVenda(d, subtotal, desconto, forma, origemId, c),
    comissoes:
      comissao > 0
        ? [
            {
              tipo: 'origem',
              refId: origemId,
              beneficiarioUid: null,
              config: null,
              baseCentavos: total,
              valorCentavos: comissao,
            },
          ]
        : [],
    subtotalCentavos: subtotal,
    descontoCentavos: desconto,
    totalCentavos: total,
    taxaCentavos: taxa,
    comissaoCentavos: comissao,
    liquidoCentavos: d['valorLiquido'] === undefined ? total - taxa : reais(d['valorLiquido']),
    itensQtd: linhas.reduce((t, l) => t + l.quantidade, 0),
    estoqueAplicado: [...porVariante].map(([varianteId, quantidade]) => ({
      varianteId,
      depositoId,
      loteId: null,
      quantidade,
    })),
    categoriaIds: uniq(linhas.map((l) => l.categoriaId)),
    colecaoIds: uniq(linhas.map((l) => l.colecaoId)),
    semCategoria: linhas.some((l) => !l.categoriaId),
    semColecao: linhas.some((l) => !l.colecaoId),
    observacoes: textoV1(d['observacoes']).slice(0, 2000),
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
  const custoItens = itensV1.map((i, n) => ({
    produtoId: linhas[n]?.produtoId ?? '',
    varianteId: linhas[n]?.varianteId ?? '',
    custoUnitarioCentavos: Math.max(0, reais(i['precoCusto'])),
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
