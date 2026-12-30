// Cálculos puros do monitor de cota do plano Spark (F9-T08; DoD-17, plano §10, RSK-01). Desde a F14-T04.e, a projeção
// do pico usa o custo de cada operação medido no emulador (`CUSTO_MEDIDO`), sobre o volume do §10.

export const LIMITE_LEITURAS_DIA = 50_000;
export const LIMITE_ESCRITAS_DIA = 20_000;
export const LIMITE_EXCLUSOES_DIA = 20_000;
export const LIMITE_ARMAZENAMENTO_BYTES = 1_073_741_824; // 1 GiB

export const BYTES_POR_VENDA = 10 * 1024;
export const BYTES_POR_FOTO = 300 * 1024;

export const METRICAS_FIRESTORE = Object.freeze({
  leituras: 'firestore.googleapis.com/document/read_count',
  escritas: 'firestore.googleapis.com/document/write_count',
  exclusoes: 'firestore.googleapis.com/document/delete_count',
  armazenamento: 'firestore.googleapis.com/storage/size',
});

const naoNegativo = (valor) => {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Percentual do consumo sobre o limite do Spark. */
export function calcularPercentual(valor, limite) {
  const lim = naoNegativo(limite);
  if (lim === 0) return 0;
  return (naoNegativo(valor) / lim) * 100;
}

/** Classifica o percentual na régua do plano: ok (<= 40%), atencao (<= 75%), critico (> 75%). */
export function classificarStatusCota(percentual) {
  const pct = naoNegativo(percentual);
  if (pct <= 40) return 'ok';
  if (pct <= 75) return 'atencao';
  return 'critico';
}

/** Resumo de uma métrica em valor absoluto, limite, percentual e status. */
export function resumirMetrica(valor, limite) {
  const v = naoNegativo(valor);
  const percentual = calcularPercentual(v, limite);
  return {
    valor: v,
    limite,
    percentual,
    status: classificarStatusCota(percentual),
  };
}

/** Estimativa de armazenamento por empresa (§10): 10 KiB por venda + 300 KiB por foto. */
export function estimarArmazenamentoEmpresa({ vendas = 0, fotos = 0 } = {}) {
  return naoNegativo(vendas) * BYTES_POR_VENDA + naoNegativo(fotos) * BYTES_POR_FOTO;
}

function diaDoPonto(intervalo) {
  const bruto = intervalo?.startTime || intervalo?.endTime;
  if (!bruto || typeof bruto !== 'string') return null;
  const ms = Date.parse(bruto);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toISOString().slice(0, 10);
}

function instanteDoPonto(intervalo) {
  const bruto = intervalo?.endTime || intervalo?.startTime;
  if (!bruto || typeof bruto !== 'string') return 0;
  const ms = Date.parse(bruto);
  return Number.isFinite(ms) ? ms : 0;
}

function valorDoPonto(valor) {
  if (!valor || typeof valor !== 'object') return 0;
  const bruto = valor.int64Value ?? valor.doubleValue ?? 0;
  return naoNegativo(bruto);
}

function chaveDaMetrica(tipo) {
  if (typeof tipo !== 'string') return null;
  if (tipo === METRICAS_FIRESTORE.leituras || tipo.endsWith('/document/read_count')) return 'leituras';
  if (tipo === METRICAS_FIRESTORE.escritas || tipo.endsWith('/document/write_count')) return 'escritas';
  if (tipo === METRICAS_FIRESTORE.exclusoes || tipo.endsWith('/document/delete_count')) return 'exclusoes';
  if (tipo === METRICAS_FIRESTORE.armazenamento || tipo.endsWith('/storage/size')) return 'armazenamento';
  return null;
}

/**
 * Agrega `timeSeries` do Cloud Monitoring por dia (`AAAA-MM-DD`) e calcula percentuais e status.
 * @param {any[]} series
 * @param {{ armazenamentoFallbackBytes?: number | null }} [opcoes]
 */
export function agregarTimeSeriesPorDia(series = [], opcoes = {}) {
  const porDia = new Map();
  const obterDia = (dia) => {
    let reg = porDia.get(dia);
    if (!reg) {
      reg = { dia, leituras: 0, escritas: 0, exclusoes: 0, storagePorSerie: new Map() };
      porDia.set(dia, reg);
    }
    return reg;
  };

  let teveStorageMetric = false;
  (Array.isArray(series) ? series : []).forEach((serie, indiceSerie) => {
    const chave = chaveDaMetrica(serie?.metric?.type);
    if (!chave) return;
    for (const ponto of serie?.points ?? []) {
      const dia = diaDoPonto(ponto?.interval);
      if (!dia) continue;
      const valor = valorDoPonto(ponto?.value);
      const reg = obterDia(dia);
      if (chave === 'armazenamento') {
        teveStorageMetric = true;
        const instante = instanteDoPonto(ponto?.interval);
        const anterior = reg.storagePorSerie.get(indiceSerie);
        if (!anterior || instante >= anterior.instante) {
          reg.storagePorSerie.set(indiceSerie, { instante, valor });
        }
      } else {
        reg[chave] += valor;
      }
    }
  });

  const diasOrdenados = [...porDia.values()].sort((a, b) => a.dia.localeCompare(b.dia));
  let ultimoStorageMetric = null;

  const dias = diasOrdenados.map((d) => {
    let armazenamentoBytes = null;
    if (d.storagePorSerie.size > 0) {
      armazenamentoBytes = [...d.storagePorSerie.values()].reduce((acc, item) => acc + item.valor, 0);
      ultimoStorageMetric = armazenamentoBytes;
    }
    return {
      dia: d.dia,
      leituras: resumirMetrica(d.leituras, LIMITE_LEITURAS_DIA),
      escritas: resumirMetrica(d.escritas, LIMITE_ESCRITAS_DIA),
      exclusoes: resumirMetrica(d.exclusoes, LIMITE_EXCLUSOES_DIA),
      armazenamentoBytes,
    };
  });

  const maior = (campo) => dias.reduce((max, d) => Math.max(max, d[campo].valor), 0);
  const pico = {
    leituras: resumirMetrica(maior('leituras'), LIMITE_LEITURAS_DIA),
    escritas: resumirMetrica(maior('escritas'), LIMITE_ESCRITAS_DIA),
    exclusoes: resumirMetrica(maior('exclusoes'), LIMITE_EXCLUSOES_DIA),
  };

  const fallback =
    opcoes.armazenamentoFallbackBytes === null || opcoes.armazenamentoFallbackBytes === undefined
      ? null
      : naoNegativo(opcoes.armazenamentoFallbackBytes);
  const bytesArmazenamento = teveStorageMetric ? ultimoStorageMetric : fallback;
  const origemArmazenamento = teveStorageMetric ? 'monitoring' : fallback !== null ? 'estimado' : 'indisponivel';

  return {
    dias,
    pico,
    armazenamento: {
      origem: origemArmazenamento,
      ...resumirMetrica(bytesArmazenamento ?? 0, LIMITE_ARMAZENAMENTO_BYTES),
      bytes: bytesArmazenamento,
    },
  };
}

/**
 * O volume do pico do plano §10, por loja (premissas, não medidas): 10 aparelhos, 500 produtos, 10 depósitos e 300 vendas
 * no dia de pico, com 4 feiras por mês.
 */
export const VOLUME_PICO_SECAO_10 = Object.freeze({
  aparelhos: 10,
  aberturasPorDia: 4,
  vendasPorDia: 300,
  /** Os aparelhos com a aba Vendas, Produtos ou Estoque aberta, que recebem cada venda. */
  aparelhosComVendasOuEstoque: 3,
  /** Aberturas da aba Vendas e trocas de filtro, por aparelho. */
  consultasDoHistoricoPorAparelho: 10,
  /** Os resumos dos 31 dias do histórico (D-105): 4 feiras e 4 dias de loja. */
  diasComVendaEm31Dias: 8,
  /** Os resumos de 6 meses do ranking do PDV, lidos uma vez por dia em cada aparelho (cache diário). */
  resumosEm6Meses: 60,
  /** As vendas de 31 dias, que um pedido de lucro lê (4 feiras de 300 vendas; D-105). */
  vendasEm31Dias: 1_200,
  pedidosDeLucroPorDia: 2,
  /** Filtros combinados abertos por dia (origem com categoria, por exemplo; F15-T05.c, AF-63). */
  filtrosCombinadosPorDia: 2,
  /** As vendas de uma origem em 31 dias (uma feira), que um filtro combinado lê. */
  vendasDeUmaOrigemEm31Dias: 300,
  escritasAdministrativas: 500,
  exclusoesPorDia: 0,
});

/**
 * O custo de cada operação, medido no emulador (F14-T04, R-0235 a R-0239), em documentos. O E2E
 * `tests/e2e/custoDeLeituras.spec.ts` mede cada fluxo e confere estes números; os que crescem com o volume estão por
 * unidade. "Pedidos" são as consultas, contagens, leituras de documento e listeners abertos no servidor.
 */
export const CUSTO_MEDIDO = Object.freeze({
  /** Abertura com o cache: Sistema, Usuarios, Membros, Empresas, Lojas e as 2 configurações da loja. */
  leiturasDaSessaoPorAbertura: 13,
  /** Categorias, Colecoes, Origens, Depositos, Produtos, ProdutosCustos, RegrasPreco e Promocoes. */
  colecoesIncrementais: 8,
  /** Em cada uma, a contagem e o delta, que traz ao menos o último documento alterado. */
  leiturasPorColecaoIncremental: 2,
  pedidosPorAbertura: 29,
  /** Venda, depósito, resumo, uso e auditoria; nenhuma leitura no aparelho que vende nem no PDV dos outros. */
  escritasPorVenda: 5,
  /** Com a aba Vendas aberta: o resumo do dia e a venda na página ouvida (F14-T04.d). Com Produtos ou Estoque, 1. */
  leiturasPorVendaComVendasAberta: 2,
  /** A página ouvida do histórico (25) e o documento que diz se há mais. */
  leiturasDaPaginaDoHistorico: 26,
  /** Os resumos do período, uma vez: o 1º cálculo espera o retrato do listener (F14-T04.e). */
  leiturasDosResumosPorDiaComVenda: 1,
  pedidosPorConsultaDoHistorico: 2,
  /** O pedido do lucro lê as vendas do período, sem o custo gravado das v2 (F14-T04.c). */
  leiturasPorVendaNoLucro: 1,
  /**
   * Um filtro combinado ouve as vendas da origem no período e filtra no aparelho: a lista, os indicadores e o lucro
   * saem delas, e uma venda nova custa o mesmo que na página ouvida (F15-T05.c).
   */
  leiturasPorVendaNoFiltroCombinado: 1,
  /** O produto, a versão nova e a auditoria. */
  escritasPorEdicaoDeProduto: 3,
  /** Num aparelho com o app aberto: o produto alterado, pelo delta da sincronização incremental. */
  leiturasPorEdicaoNoOutroAparelho: 1,
});

/**
 * As leituras das regras, estimadas pela conta estática do `firestore.rules` (sem o cache das leituras repetidas, que
 * o servidor não cobra de novo): um limite superior (RSK-24). A homologação não foi medida (decisão do usuário, R-0236).
 */
export const REGRAS_ESTIMADAS = Object.freeze({
  /** O membro e a empresa, nas coleções da empresa e da loja. */
  leiturasPorPedido: 2,
  /** O lote da venda: "venda: 13 de 20". */
  leiturasPorVenda: 13,
  /** O lote da edição de produto: o produto (6), a versão (1) e a auditoria (1), 8 de 20. */
  leiturasPorEdicaoDeProduto: 8,
});

/** Projeção do pico diário do plano §10 com o custo medido, conferindo a DoD-17 (<= 40% da cota Spark). */
export function calcularProjecaoPicoSecao10(overrides = {}) {
  const v = { ...VOLUME_PICO_SECAO_10, ...overrides };
  const c = CUSTO_MEDIDO;
  const r = REGRAS_ESTIMADAS;
  const n = (campo) => naoNegativo(v[campo]);

  const aberturas = n('aparelhos') * n('aberturasPorDia');
  const consultas = n('aparelhos') * n('consultasDoHistoricoPorAparelho');
  const edicoes = Math.ceil(n('escritasAdministrativas') / c.escritasPorEdicaoDeProduto);

  const abertura =
    aberturas * (c.leiturasDaSessaoPorAbertura + c.colecoesIncrementais * c.leiturasPorColecaoIncremental);
  const rankingPdv = n('aparelhos') * n('resumosEm6Meses');
  const repercussao = n('vendasPorDia') * n('aparelhosComVendasOuEstoque') * c.leiturasPorVendaComVendasAberta;
  const historico =
    consultas * (c.leiturasDosResumosPorDiaComVenda * n('diasComVendaEm31Dias') + c.leiturasDaPaginaDoHistorico);
  const filtrosCombinados =
    n('filtrosCombinadosPorDia') * n('vendasDeUmaOrigemEm31Dias') * c.leiturasPorVendaNoFiltroCombinado;
  const lucro = n('pedidosDeLucroPorDia') * n('vendasEm31Dias') * c.leiturasPorVendaNoLucro;
  const cadastro = edicoes * c.leiturasPorEdicaoNoOutroAparelho * n('aparelhos');
  const pedidos =
    aberturas * c.pedidosPorAbertura +
    consultas * c.pedidosPorConsultaDoHistorico +
    n('pedidosDeLucroPorDia') +
    n('filtrosCombinadosPorDia');
  const regras =
    pedidos * r.leiturasPorPedido + n('vendasPorDia') * r.leiturasPorVenda + edicoes * r.leiturasPorEdicaoDeProduto;
  const totalLeituras = abertura + rankingPdv + repercussao + historico + filtrosCombinados + lucro + cadastro + regras;

  const escritasVendas = n('vendasPorDia') * c.escritasPorVenda;
  const escritasAdministrativas = n('escritasAdministrativas');

  const leituras = resumirMetrica(totalLeituras, LIMITE_LEITURAS_DIA);
  const escritas = resumirMetrica(escritasVendas + escritasAdministrativas, LIMITE_ESCRITAS_DIA);
  const exclusoes = resumirMetrica(n('exclusoesPorDia'), LIMITE_EXCLUSOES_DIA);

  return {
    premissas: v,
    detalheLeituras: { abertura, rankingPdv, repercussao, historico, filtrosCombinados, lucro, cadastro, regras },
    detalheEscritas: { vendas: escritasVendas, administrativas: escritasAdministrativas },
    leituras,
    escritas,
    exclusoes,
    atendeDoD17: leituras.percentual <= 40 && escritas.percentual <= 40 && exclusoes.percentual <= 40,
  };
}
