// Cálculos puros do monitor de cota do plano Spark (F9-T08; DoD-17, plano §10, RSK-01).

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

export const PREMISSAS_PICO_SECAO_10 = Object.freeze({
  aparelhos: 10,
  aberturasPorDia: 4,
  leiturasPorAbertura: 100,
  vendasPorDia: 300,
  ouvintesAtivos: 3,
  leiturasPorRepercussao: 2,
  consultasPorAparelho: 10,
  leiturasPorConsulta: 30,
  leiturasRankingPdv: 600,
  leiturasRegras: 2900,
  escritasPorVenda: 6,
  escritasAdministrativas: 500,
  exclusoesPorDia: 0,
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

/** Projeção do pico diário do plano §10, conferindo DoD-17 (<= 40% da cota Spark). */
export function calcularProjecaoPicoSecao10(overrides = {}) {
  const p = { ...PREMISSAS_PICO_SECAO_10, ...overrides };
  const abertura = naoNegativo(p.aparelhos) * naoNegativo(p.aberturasPorDia) * naoNegativo(p.leiturasPorAbertura);
  const repercussao =
    naoNegativo(p.vendasPorDia) * naoNegativo(p.ouvintesAtivos) * naoNegativo(p.leiturasPorRepercussao);
  const consultas = naoNegativo(p.aparelhos) * naoNegativo(p.consultasPorAparelho) * naoNegativo(p.leiturasPorConsulta);
  const rankingPdv = naoNegativo(p.leiturasRankingPdv);
  const regras = naoNegativo(p.leiturasRegras);
  const totalLeituras = abertura + repercussao + consultas + rankingPdv + regras;

  const escritasVendas = naoNegativo(p.vendasPorDia) * naoNegativo(p.escritasPorVenda);
  const escritasAdministrativas = naoNegativo(p.escritasAdministrativas);
  const totalEscritas = escritasVendas + escritasAdministrativas;
  const totalExclusoes = naoNegativo(p.exclusoesPorDia);

  const leituras = resumirMetrica(totalLeituras, LIMITE_LEITURAS_DIA);
  const escritas = resumirMetrica(totalEscritas, LIMITE_ESCRITAS_DIA);
  const exclusoes = resumirMetrica(totalExclusoes, LIMITE_EXCLUSOES_DIA);

  return {
    premissas: p,
    detalheLeituras: { abertura, repercussao, consultas, rankingPdv, regras },
    detalheEscritas: { vendas: escritasVendas, administrativas: escritasAdministrativas },
    leituras,
    escritas,
    exclusoes,
    atendeDoD17: leituras.percentual <= 40 && escritas.percentual <= 40 && exclusoes.percentual <= 40,
  };
}
