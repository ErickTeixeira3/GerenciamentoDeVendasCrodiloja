// Vendas da reversão da virada (F6-T08; plano §6.1): a venda v2 de volta ao formato v1 da R4 (`vendaDoPdvV1`,
// `criarNoLote`, a edição e o cancelamento), e a comparação com a venda da raiz. Funções puras.
import { ATOR_DA_MIGRACAO, idDeReferencia, textoV1 } from './comuns';
import { ACAO_DA_REVERSAO, AUTOR_DA_REVERSAO, type DocLido, type EntradaDaReversao } from './reversaoTipos';
import { reais } from './vendaLegada';
import { codificar, codificarCampos, type CamposRest, type Documento, type Instante, type ValorRest } from './valores';

// ——— Valores ———

const reaisDe = (centavos: unknown): number => (Number(centavos) || 0) / 100;
const MOEDA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
export const lista = (v: unknown): Documento[] => (Array.isArray(v) ? (v as Documento[]) : []);
const isoDe = (v: unknown): string | null =>
  v && typeof v === 'object' && 'iso' in v ? (v as Instante).toDate().toISOString() : null;

/** `origemPreco` v2 → v1 (o inverso do da M012; `precificacao/dominio/legado.ts` da R4). */
const ORIGEM_DO_PRECO_V1: Readonly<Record<string, string>> = {
  TABELA: 'TABELA_PADRAO',
  REGRA_PRODUTO: 'REGRA_ORIGEM_PRODUTO',
  REGRA_COLECAO: 'REGRA_ORIGEM_COLECAO',
  REGRA_CATEGORIA: 'REGRA_ORIGEM_CATEGORIA',
  MANUAL: 'EDICAO_MANUAL',
};

/** `Ajuste` v2 → `{ tipo, valor }` gravado na R4 (`pct` em %, `val` em reais). */
function ajusteGravadoV1(config: unknown, valorCentavos: number): { tipo: 'pct' | 'val'; valor: number } {
  const c = config as Documento | null;
  if (c?.['modo'] === 'percentual') return { tipo: 'pct', valor: (Number(c['bp']) || 0) / 100 };
  if (c?.['modo'] === 'valor') return { tipo: 'val', valor: reaisDe(c['centavos']) };
  return { tipo: 'val', valor: reaisDe(valorCentavos) };
}

const configurado = (config: unknown, valor: number) => {
  const { tipo, valor: v } = ajusteGravadoV1(config, valor);
  return { tipo, valorConfigurado: v };
};

/** A `auditoriaDesconto` da R4 (`vendaDoPdvV1`) a partir dos `ajustes` da venda v2. */
export function auditoriaDoDescontoV1(v: Documento): Documento {
  const ajustes = lista(v['ajustes']);
  const desconto = Number(v['descontoCentavos']) || 0;
  const de = (tipo: string) => ajustes.filter((a) => a['tipo'] === tipo);
  const manual = de('MANUAL')[0];
  const regra = de('DESCONTO_REGRA')[0];
  const forma = de('FORMA_PAGAMENTO')[0];
  const promocoes = de('PROMOCAO');
  const automatico = ajustes
    .filter((a) => a['automatico'] === true)
    .reduce((t, a) => t + Number(a['valorCentavos']), 0);
  const natureza =
    desconto <= 0
      ? 'NENHUM'
      : regra
        ? 'REGRA_ORIGEM'
        : manual || !(promocoes.length || forma)
          ? 'MANUAL'
          : promocoes.length && forma
            ? 'COMBINADO'
            : promocoes.length
              ? 'PROMOCAO_AUTOMATICA'
              : 'FORMA_PAGAMENTO';
  const entrada = manual ?? regra;
  return {
    valorTotalDesconto: reaisDe(desconto),
    natureza,
    foiEditadoManualmente: natureza === 'MANUAL',
    valorCalculadoAutomatico: reaisDe(automatico),
    inputInformado: entrada
      ? ajusteGravadoV1(entrada['config'], Number(entrada['valorCentavos']))
      : { tipo: 'val', valor: 0 },
    promocoesAplicadas: promocoes.map((p) => ({
      id: texto(p['refId']),
      nome: texto(p['nome']),
      desconto: reaisDe(p['valorCentavos']),
    })),
    descontoFormaPagamento: forma
      ? {
          forma: texto(forma['refId']),
          ...configurado(forma['config'], Number(forma['valorCentavos'])),
          descontoCalculado: reaisDe(forma['valorCentavos']),
        }
      : null,
    descontoRegraOrigem: regra
      ? {
          regraId: texto(regra['refId']),
          origemNome: texto(v['origemNome']),
          ...configurado(regra['config'], Number(regra['valorCentavos'])),
        }
      : null,
  };
}

/** Custo unitário (centavos) de um item: o da venda (`VendasCustos`), senão o do produto hoje, senão 0. */
function custoDoItem(e: EntradaDaReversao, vendaId: string, item: Documento): number {
  const daVenda = lista(e.custosDasVendas.get(vendaId)?.['itens']).find(
    (c) => c['varianteId'] === item['varianteId'] || c['produtoId'] === item['produtoId'],
  );
  if (daVenda) return Number(daVenda['custoUnitarioCentavos']) || 0;
  const porVariante = e.custosDosProdutos.get(texto(item['produtoId']))?.['porVariante'] as Documento | undefined;
  return Number((porVariante?.[texto(item['varianteId'])] as Documento | undefined)?.['custoCentavos']) || 0;
}

/** Itens no formato da R4 (`itemDaVendaV1`): preços em reais e `''` sem categoria ou coleção. */
function itensV1(e: EntradaDaReversao, vendaId: string, v: Documento): Documento[] {
  const regraId = ((v['contextoPreco'] as Documento | null)?.['regra'] as Documento | null)?.['id'] ?? null;
  return lista(v['itens']).map((i) => {
    const origem = texto(i['origemPreco']);
    return {
      produtoId: texto(i['produtoId']),
      nome: texto(i['nome']),
      precoUnitario: reaisDe(i['precoUnitarioCentavos']),
      precoOriginal: reaisDe(i['precoTabelaCentavos']),
      origemPreco: ORIGEM_DO_PRECO_V1[origem] ?? 'TABELA_PADRAO',
      regraPrecoId: origem.startsWith('REGRA_') ? (regraId as string | null) : null,
      regraPrecoNome: null,
      precoCusto: reaisDe(custoDoItem(e, vendaId, i)),
      categoriaId: texto(i['categoriaId']),
      colecaoId: texto(i['colecaoId']),
      quantidade: Number(i['quantidade']) || 0,
      subtotal: reaisDe(i['subtotalCentavos']),
    };
  });
}

/** Entrada do histórico v1 (`entradaDeLogV1` da R4). */
function entradaDoLog(
  acao: string,
  uid: string,
  em: string,
  detalhes: string,
  e: EntradaDaReversao,
  alteracoes?: Documento,
) {
  return {
    acao,
    por: e.emailDe(uid) ?? AUTOR_DA_REVERSAO,
    uid,
    em,
    detalhes,
    ...(alteracoes ? { alteracoes } : {}),
  };
}

export const entradaDaReversao = (e: EntradaDaReversao, detalhes: string, alteracoes: Documento) =>
  entradaDoLog(ACAO_DA_REVERSAO, ATOR_DA_MIGRACAO, e.agora.toDate().toISOString(), detalhes, e, {
    execucao: e.execucao,
    ...alteracoes,
  });

/** Os campos de conteúdo da venda v1 (os que a edição da R4 grava) a partir da v2. */
function conteudoV1(e: EntradaDaReversao, id: string, v: Documento): Documento {
  const forma = texto(lista(v['pagamentos'])[0]?.['forma']);
  return {
    eventoId: texto(v['origemId']),
    eventoNome: texto(v['origemNome']),
    origemId: texto(v['origemId']),
    origemNome: texto(v['origemNome']),
    formaPagamento: forma,
    comissao: reaisDe(v['comissaoCentavos']),
    taxaPagamento: reaisDe(v['taxaCentavos']),
    valorLiquido: reaisDe(v['liquidoCentavos']),
    itens: itensV1(e, id, v),
    subtotal: reaisDe(v['subtotalCentavos']),
    desconto: reaisDe(v['descontoCentavos']),
    valorTotal: reaisDe(v['totalCentavos']),
    observacoes: texto(v['observacoes']),
  };
}

/** Os campos do cancelamento da R4 (`camposDeExclusao` com `cancelada: true`). */
function cancelamentoV1(e: EntradaDaReversao, v: Documento): Documento {
  const c = (v['cancelamento'] as Documento | null) ?? {};
  const porUid = texto(c['porUid']) || ATOR_DA_MIGRACAO;
  const motivo = texto(c['motivo']);
  return {
    cancelada: true,
    excluido: true,
    excluidoEm: (c['em'] as Instante | undefined) ?? (v['atualizadoEm'] as Instante),
    excluidoPor: e.emailDe(porUid) ?? AUTOR_DA_REVERSAO,
    excluidoPorUid: porUid,
    ...(motivo ? { motivoCancelamento: motivo } : {}),
  };
}

const logDoCancelamento = (e: EntradaDaReversao, v: Documento) => {
  const c = (v['cancelamento'] as Documento | null) ?? {};
  const porUid = texto(c['porUid']) || ATOR_DA_MIGRACAO;
  return entradaDoLog(
    'CANCELAMENTO',
    porUid,
    isoDe(c['em']) ?? isoDe(v['atualizadoEm']) ?? '',
    'Venda cancelada no modelo novo (estoque estornado, registro mantido no banco)',
    e,
  );
};

/** A venda nova (registrada no modelo novo) no formato v1 completo da R4. */
export function vendaV1Nova(e: EntradaDaReversao, id: string, v: Documento): Documento {
  const vendedor = texto(v['criadoPorUid']) || texto(v['vendedorUid']) || ATOR_DA_MIGRACAO;
  const atualizou = texto(v['atualizadoPorUid']) || vendedor;
  const cancelada = v['status'] === 'cancelada';
  const regraId = ((v['contextoPreco'] as Documento | null)?.['regra'] as Documento | null)?.['id'] ?? null;
  const logs: Documento[] = [
    entradaDoLog(
      'CRIACAO',
      vendedor,
      isoDe(v['registradaEm']) ?? isoDe(v['criadoEm']) ?? '',
      `Venda criada no PDV do modelo novo (Total: ${MOEDA.format(reaisDe(v['totalCentavos']))})`,
      e,
    ),
  ];
  if (cancelada) logs.push(logDoCancelamento(e, v));
  logs.push(
    entradaDaReversao(e, 'Venda trazida de volta do modelo novo (reversão da virada)', {
      versaoV2: Number(v['versao']) || 1,
    }),
  );
  return {
    ...conteudoV1(e, id, v),
    depositoId: texto(v['depositoId']),
    depositoNome: texto(v['depositoNome']),
    regraPrecoId: regraId as string | null,
    taxaPagamentoConfig: null,
    auditoriaDesconto: auditoriaDoDescontoV1(v),
    criadoPor: e.emailDe(vendedor) ?? AUTOR_DA_REVERSAO,
    ...(typeof v['appVersao'] === 'string' ? { appVersao: v['appVersao'] } : {}),
    excluido: false,
    criadoEm: v['criadoEm'] as Instante,
    atualizadoEm: v['atualizadoEm'] as Instante,
    criadoPorUid: vendedor,
    atualizadoPor: e.emailDe(atualizou) ?? AUTOR_DA_REVERSAO,
    historicoLogs: logs,
    ...(cancelada ? cancelamentoV1(e, v) : {}),
  };
}

// ——— Comparação da venda da raiz com a v2 ———

/** Subtotal de um item da raiz em centavos (sem o campo, preço × quantidade, como a M012). */
const subtotalDoItemDaRaiz = (i: Documento): number =>
  i['subtotal'] === undefined ? reais(i['precoUnitario']) * (Number(i['quantidade']) || 0) : reais(i['subtotal']);

/** Um total da venda da raiz em centavos (sem o `subtotal`, a soma dos itens, como a M012). */
const centavosDaRaiz = (d: Documento, campo: string): number =>
  campo === 'subtotal' && d['subtotal'] === undefined
    ? lista(d['itens']).reduce((t, i) => t + subtotalDoItemDaRaiz(i), 0)
    : reais(d[campo]);

/** Os itens da raiz e os da v2 são os mesmos (produto, quantidade, preço e subtotal, na mesma ordem)? */
function mesmosItens(raiz: Documento, v: Documento): boolean {
  const a = lista(raiz['itens']);
  const b = lista(v['itens']);
  return (
    a.length === b.length &&
    a.every((i, n) => {
      const j = b[n] as Documento;
      const qtd = Number(i['quantidade']) || 0;
      const preco = reais(i['precoUnitario']);
      return (
        idDeReferencia(i['produtoId']) === j['produtoId'] &&
        qtd === j['quantidade'] &&
        preco === j['precoUnitarioCentavos'] &&
        subtotalDoItemDaRaiz(i) === j['subtotalCentavos']
      );
    })
  );
}

/** O que mudou entre a venda da raiz e a v2, nos campos que a edição da R4 grava. */
function mudancasDoConteudo(raiz: Documento, v: Documento): string[] {
  const mudou: string[] = [];
  if (!mesmosItens(raiz, v)) mudou.push('itens');
  const totais: [string, string][] = [
    ['subtotal', 'subtotalCentavos'],
    ['desconto', 'descontoCentavos'],
    ['valorTotal', 'totalCentavos'],
  ];
  for (const [v1, v2] of totais) if (centavosDaRaiz(raiz, v1) !== v[v2]) mudou.push(v1);
  // Sem forma gravada, a M012 usa `pix`.
  if ((textoV1(raiz['formaPagamento']) || 'pix') !== texto(lista(v['pagamentos'])[0]?.['forma']))
    mudou.push('formaPagamento');
  if (textoV1(raiz['origemId'], raiz['eventoId']) !== v['origemId']) mudou.push('origem');
  if (textoV1(raiz['observacoes']) !== textoV1(v['observacoes'])) mudou.push('observacoes');
  return mudou;
}

/** Itens v1 da venda legada editada: cada item parte do da raiz do mesmo produto (mantém os campos de hoje). */
function itensDaEdicao(e: EntradaDaReversao, id: string, raiz: DocLido, v: Documento): ValorRest {
  const novos = itensV1(e, id, v);
  const daRaiz = ((raiz.fields['itens']?.['arrayValue'] as ValorRest | undefined)?.['values'] ?? []) as ValorRest[];
  const usados = new Set<number>();
  const valores = novos.map((novo) => {
    const n = lista(raiz.dados['itens']).findIndex(
      (i, k) => !usados.has(k) && idDeReferencia(i['produtoId']) === novo['produtoId'],
    );
    if (n < 0) return codificar(novo);
    usados.add(n);
    const base = ((daRaiz[n]?.['mapValue'] as ValorRest | undefined)?.['fields'] ?? {}) as CamposRest;
    const { precoCusto: _custo, regraPrecoId: _regra, regraPrecoNome: _nome, ...mudaveis } = novo;
    return { mapValue: { fields: { ...base, ...codificarCampos(mudaveis) } } };
  });
  return { arrayValue: valores.length ? { values: valores } : {} };
}

export const comLogs = (fields: CamposRest, entradas: readonly Documento[]): ValorRest => {
  const atuais = ((fields['historicoLogs']?.['arrayValue'] as ValorRest | undefined)?.['values'] ?? []) as ValorRest[];
  return { arrayValue: { values: [...atuais, ...entradas.map((x) => codificar(x))] } };
};

/**
 * A venda legada, como a edição e o cancelamento da R4 a deixariam: a da raiz com os campos que mudaram. `null` se
 * nada mudou.
 */
export function vendaV1Alterada(
  e: EntradaDaReversao,
  id: string,
  raiz: DocLido,
  v: Documento,
): { fields: CamposRest; mudou: string[] } | null {
  const canceladaNaRaiz = Boolean(raiz.dados['cancelada'] || raiz.dados['excluido']);
  const canceladaNaV2 = v['status'] === 'cancelada';
  const conteudo = canceladaNaV2 && canceladaNaRaiz ? [] : mudancasDoConteudo(raiz.dados, v);
  const mudou = [...conteudo, ...(canceladaNaV2 !== canceladaNaRaiz ? ['cancelamento'] : [])];
  if (!mudou.length) return null;

  const campos: Documento = {};
  const logs: Documento[] = [];
  const atualizou = texto(v['atualizadoPorUid']) || ATOR_DA_MIGRACAO;
  if (conteudo.length) {
    const { itens: _itens, ...resto } = conteudoV1(e, id, v);
    Object.assign(campos, resto);
    if (conteudo.includes('desconto')) {
      const desconto = reaisDe(v['descontoCentavos']);
      campos['auditoriaDesconto'] = {
        ...(raiz.dados['auditoriaDesconto'] as Documento | null),
        valorTotalDesconto: desconto,
        natureza: desconto > 0 ? 'MANUAL' : 'NENHUM',
        foiEditadoManualmente: true,
        inputInformado: { tipo: 'val', valor: desconto },
      };
    }
    logs.push(
      entradaDoLog(
        'EDICAO',
        atualizou,
        isoDe(v['atualizadoEm']) ?? '',
        `Venda editada no modelo novo (${conteudo.join(', ')})`,
        e,
      ),
    );
  }
  if (canceladaNaV2 && !canceladaNaRaiz) {
    Object.assign(campos, cancelamentoV1(e, v));
    logs.push(logDoCancelamento(e, v));
  }
  if (!canceladaNaV2 && canceladaNaRaiz) Object.assign(campos, { cancelada: false, excluido: false });
  logs.push(
    entradaDaReversao(e, `Venda trazida de volta do modelo novo (${mudou.join(', ')})`, {
      versaoV2: Number(v['versao']) || 1,
    }),
  );
  campos['atualizadoEm'] = v['atualizadoEm'] as Instante;
  campos['atualizadoPor'] = e.emailDe(atualizou) ?? AUTOR_DA_REVERSAO;
  const fields: CamposRest = {
    ...raiz.fields,
    ...codificarCampos(campos),
    ...(conteudo.includes('itens') ? { itens: itensDaEdicao(e, id, raiz, v) } : {}),
    historicoLogs: comLogs(raiz.fields, logs),
  };
  return { fields, mudou };
}
