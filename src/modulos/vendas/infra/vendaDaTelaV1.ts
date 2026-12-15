// Venda no formato da tela de hoje (v1: `vendaDoPdvV1`, a edição e os documentos da raiz) → conteúdo da venda v2
// (F6-T02.e; D-13, D-36, D-43, D-55, D-84; R-0012; plano §5.2, "Venda v2"). Uma implementação só: o repositório v2
// (a venda nova e a editada que a tela envia) e a migração M012 (`scripts/migrations/lib/vendaLegada.ts`, as vendas
// da raiz) usam esta conversão. Os valores gravados são mantidos como estão (D-13): nada é recalculado; os `ajustes`
// vêm da `auditoriaDesconto` e, sem ela ou incoerente, o desconto vira um ajuste só, com o mesmo valor. Funções puras;
// o que é só da migração (`legado`, metadados, instantes do REST, referências v1) fica nos scripts.
import { centavos, centavosDeReais, type Ajuste } from '@plataforma/dominio/dinheiro';
import { ajusteDeLegado } from '@plataforma/dominio/dinheiroLegado';

type Documento = Readonly<Record<string, unknown>>;

/** Reais gravados (número ou texto) → centavos, como o `checkout@1` lê. */
export const reaisParaCentavos = (v: unknown): number => centavosDeReais(Number(v) || 0);

/** O primeiro texto não vazio, sem espaços nas pontas; vazio se não houver (`nome`, senão `Nome`…). */
export function primeiroTexto(...valores: unknown[]): string {
  for (const v of valores) if (typeof v === 'string' && v.trim()) return v.trim();
  return '';
}

/** Id gravado como texto (a tela grava `''` sem categoria ou coleção); o resto, `null`. */
export const idDaTela = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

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

/**
 * Divide `total` entre as partes, proporcional a cada uma, pelo maior resto (plano §5.6). Soma exata, e nenhuma parte
 * recebe mais que ela mesma: um total acima da soma das partes é cortado nela.
 */
export function alocarPeloMaiorResto(total: number, partes: readonly number[]): number[] {
  const soma = partes.reduce((t, p) => t + p, 0);
  if (total <= 0 || soma <= 0) return partes.map(() => 0);
  const t = BigInt(Math.min(total, soma));
  const s = BigInt(soma);
  const base = partes.map((p) => Number((t * BigInt(p)) / s));
  let resto = Number(t) - base.reduce((x, b) => x + b, 0);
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

/** Os mesmos campos do `ItemDaVendaV2` (um tipo, e não interface, para servir também ao `Documento` dos scripts). */
export type ItemConvertido = {
  produtoId: string;
  varianteId: string;
  produtoVersao: number | null;
  tipoProduto: string;
  nome: string;
  varianteDescricao: string;
  categoriaId: string | null;
  categoriaNome: string | null;
  colecaoId: string | null;
  colecaoNome: string | null;
  unidade: string;
  quantidade: number;
  precoTabelaCentavos: number;
  precoUnitarioCentavos: number;
  origemPreco: string;
  subtotalCentavos: number;
  descontoAlocadoCentavos: number;
  totalCentavos: number;
};

export type AjusteConvertido = {
  chave: string;
  tipo: string;
  refId: string | null;
  nome: string;
  config: Ajuste | null;
  baseCentavos: number;
  valorCentavos: number;
  automatico: boolean;
};

export type ComissaoConvertida = {
  tipo: string;
  refId: string | null;
  beneficiarioUid: null;
  config: Ajuste | null;
  baseCentavos: number;
  valorCentavos: number;
};

/** Contagens para o relatório da migração (os avisos da M012). */
export interface ContagensDaConversao {
  semAuditoria: number;
  ajusteReconstruidoComoLegado: number;
}

const configDe = (x: unknown): Ajuste | null => {
  const o = x as Documento | null | undefined;
  if (!o) return null;
  const a = ajusteDeLegado(o['tipo'], o['valorConfigurado'] ?? o['valor']);
  return a.modo === 'percentual' ? { modo: 'percentual', bp: a.bp } : { modo: 'valor', centavos: a.centavos };
};

export interface OpcoesDosAjustes {
  readonly idDe?: (v: unknown) => string | null;
  readonly contagens?: ContagensDaConversao;
  /**
   * O tipo do ajuste único quando a auditoria falta ou não fecha com o desconto: `LEGADO` nas vendas antigas (R-0012);
   * `MANUAL` nas que o app grava, porque as regras só aceitam gravar um tipo conhecido.
   */
  readonly semConfiguracao?: typeof TIPO_LEGADO | 'MANUAL';
}

/** Os `ajustes` da venda a partir da `auditoriaDesconto` gravada (`vendaDoPdvV1` e a edição de hoje). */
export function ajustesDaTelaV1(
  d: Documento,
  subtotal: number,
  desconto: number,
  forma: string,
  origemId: string,
  opcoes: OpcoesDosAjustes = {},
): AjusteConvertido[] {
  const idDe = opcoes.idDe ?? idDaTela;
  const ajuste = (
    tipo: string,
    refId: string | null,
    nome: string,
    config: Ajuste | null,
    base: number,
    valor: number,
    automatico: boolean,
  ): AjusteConvertido => ({
    chave: chaveDoAjuste(tipo, refId),
    tipo,
    refId,
    nome: nome.slice(0, 200),
    config,
    baseCentavos: Math.max(0, base),
    valorCentavos: valor,
    automatico,
  });
  const semConfiguracao = opcoes.semConfiguracao ?? TIPO_LEGADO;
  const unico = (): AjusteConvertido[] =>
    desconto <= 0
      ? []
      : semConfiguracao === TIPO_LEGADO
        ? [ajuste(TIPO_LEGADO, null, 'Desconto (venda antiga)', null, subtotal, desconto, false)]
        : [
            ajuste(
              'MANUAL',
              null,
              'Desconto manual',
              { modo: 'valor', centavos: centavos(desconto) },
              subtotal,
              desconto,
              false,
            ),
          ];
  const aud = d['auditoriaDesconto'] as Documento | null | undefined;
  if (!aud) {
    if (desconto > 0 && opcoes.contagens) opcoes.contagens.semAuditoria++;
    return unico();
  }
  if (desconto <= 0) return [];
  const natureza = String(aud['natureza'] ?? '');
  let ajustes: AjusteConvertido[];
  if (natureza === 'MANUAL' || aud['foiEditadoManualmente'] === true) {
    ajustes = [ajuste('MANUAL', null, 'Desconto manual', configDe(aud['inputInformado']), subtotal, desconto, false)];
  } else if (natureza === 'REGRA_ORIGEM') {
    const config = configDe(aud['descontoRegraOrigem']);
    ajustes = [ajuste('DESCONTO_REGRA', origemId, 'Desconto da regra da origem', config, subtotal, desconto, false)];
  } else {
    ajustes = [];
    let base = subtotal;
    for (const p of (aud['promocoesAplicadas'] as Documento[] | undefined) ?? []) {
      const valor = reaisParaCentavos(p['desconto']);
      ajustes.push(ajuste('PROMOCAO', idDe(p['id']), primeiroTexto(p['nome']) || 'Promoção', null, base, valor, true));
      base -= valor;
    }
    const fp = aud['descontoFormaPagamento'] as Documento | null | undefined;
    if (fp) {
      const valor = reaisParaCentavos(fp['descontoCalculado']);
      ajustes.push(ajuste('FORMA_PAGAMENTO', forma, `Desconto ${forma}`, configDe(fp), base, valor, true));
    }
  }
  if (ajustes.reduce((t, a) => t + a.valorCentavos, 0) !== desconto) {
    if (opcoes.contagens) opcoes.contagens.ajusteReconstruidoComoLegado++;
    return unico();
  }
  return ajustes;
}

/** O que a conversão sabe do catálogo: o nome da categoria e da coleção e, na venda nova, o produto no cache. */
export interface ReferenciasDaTela {
  readonly categorias: ReadonlyMap<string, string>;
  readonly colecoes: ReadonlyMap<string, string>;
  /** A versão, o tipo e a unidade do produto (a variante única tem o id dele, D-51). Sem ele: `null`, `simples`, `un`. */
  readonly produto?: (produtoId: string) => ProdutoDaLinha | null;
}

export interface ProdutoDaLinha {
  readonly versao: number | null;
  readonly tipo: string;
  readonly unidade: string;
}

export interface OpcoesDaConversao extends OpcoesDosAjustes {
  readonly origemId: string;
  readonly depositoId: string;
  /** A venda cancelada não tem estoque aplicado. */
  readonly cancelada: boolean;
  readonly referencias: ReferenciasDaTela;
  /** A configuração da comissão (a da regra da origem), quando se sabe; as vendas antigas ficam com `null`. */
  readonly configDaComissao?: Ajuste | null;
}

/** O conteúdo da venda v2 que sai da venda da tela (sem identificação, metadados, contexto de preço nem situação). */
export type ConteudoConvertido = {
  pagamentos: { forma: string; valorCentavos: number; parcelas: number; transacao: null }[];
  itens: ItemConvertido[];
  ajustes: AjusteConvertido[];
  comissoes: ComissaoConvertida[];
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  taxaCentavos: number;
  comissaoCentavos: number;
  liquidoCentavos: number;
  itensQtd: number;
  estoqueAplicado: { varianteId: string; depositoId: string; loteId: null; quantidade: number }[];
  categoriaIds: string[];
  colecaoIds: string[];
  semCategoria: boolean;
  semColecao: boolean;
  observacoes: string;
};

/** A venda da tela (reais, `itens` com `precoUnitario`…) → o conteúdo da venda v2, em centavos. */
export function conteudoDaTelaV1(d: Documento, opcoes: OpcoesDaConversao): ConteudoConvertido {
  const idDe = opcoes.idDe ?? idDaTela;
  const { referencias: refs, depositoId, origemId } = opcoes;
  const forma = primeiroTexto(d['formaPagamento']) || 'pix';
  const itensV1 = (d['itens'] as Documento[] | undefined) ?? [];
  const itens: ItemConvertido[] = itensV1.map((i) => {
    const quantidade = Number(i['quantidade']) || 0;
    const preco = reaisParaCentavos(i['precoUnitario']);
    const categoriaId = idDe(i['categoriaId']);
    const colecaoId = idDe(i['colecaoId']);
    const produtoId = idDe(i['produtoId']) ?? '';
    const produto = refs.produto?.(produtoId) ?? null;
    return {
      produtoId,
      varianteId: produtoId,
      produtoVersao: produto?.versao ?? null,
      tipoProduto: produto?.tipo ?? 'simples',
      nome: primeiroTexto(i['nome']).slice(0, 200),
      varianteDescricao: '',
      categoriaId,
      categoriaNome: categoriaId ? (refs.categorias.get(categoriaId) ?? null) : null,
      colecaoId,
      colecaoNome: colecaoId ? (refs.colecoes.get(colecaoId) ?? null) : null,
      unidade: produto?.unidade ?? 'un',
      quantidade,
      precoTabelaCentavos: reaisParaCentavos(i['precoOriginal'] ?? i['precoUnitario']),
      precoUnitarioCentavos: preco,
      origemPreco: ORIGEM_DO_PRECO[String(i['origemPreco'] ?? '')] ?? 'TABELA',
      subtotalCentavos: i['subtotal'] === undefined ? preco * quantidade : reaisParaCentavos(i['subtotal']),
      descontoAlocadoCentavos: 0,
      totalCentavos: 0,
    };
  });
  const subtotal =
    d['subtotal'] === undefined ? itens.reduce((t, l) => t + l.subtotalCentavos, 0) : reaisParaCentavos(d['subtotal']);
  const desconto = reaisParaCentavos(d['desconto']);
  const total = reaisParaCentavos(d['valorTotal']);
  const taxa = reaisParaCentavos(d['taxaPagamento']);
  const comissao = reaisParaCentavos(d['comissao']);
  const alocado = alocarPeloMaiorResto(
    desconto,
    itens.map((l) => l.subtotalCentavos),
  );
  itens.forEach((l, n) => {
    l.descontoAlocadoCentavos = alocado[n] ?? 0;
    l.totalCentavos = l.subtotalCentavos - l.descontoAlocadoCentavos;
  });
  const porVariante = new Map<string, number>();
  if (!opcoes.cancelada)
    for (const l of itens) porVariante.set(l.varianteId, (porVariante.get(l.varianteId) ?? 0) + l.quantidade);
  const unicos = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => Boolean(x)))];
  return {
    pagamentos: [{ forma, valorCentavos: total, parcelas: 1, transacao: null }],
    itens,
    ajustes: ajustesDaTelaV1(d, subtotal, desconto, forma, origemId, opcoes),
    comissoes:
      comissao > 0
        ? [
            {
              tipo: 'origem',
              refId: origemId,
              beneficiarioUid: null,
              config: opcoes.configDaComissao ?? null,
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
    liquidoCentavos: d['valorLiquido'] === undefined ? total - taxa : reaisParaCentavos(d['valorLiquido']),
    itensQtd: itens.reduce((t, l) => t + l.quantidade, 0),
    estoqueAplicado: [...porVariante].map(([varianteId, quantidade]) => ({
      varianteId,
      depositoId,
      loteId: null,
      quantidade,
    })),
    categoriaIds: unicos(itens.map((l) => l.categoriaId)),
    colecaoIds: unicos(itens.map((l) => l.colecaoId)),
    semCategoria: itens.some((l) => !l.categoriaId),
    semColecao: itens.some((l) => !l.colecaoId),
    observacoes: primeiroTexto(d['observacoes']).slice(0, 2000),
  };
}
