// Monitor de cota do plano Spark, SOMENTE LEITURA (F9-T08; DoD-17, plano §10, RSK-01).
//
// Uso (na raiz do repositório):
//   npm run ops:cota -- [--env prod|hml] [--dias 7] [--json] [--agendar]
//
// - Lê métricas do Cloud Monitoring (`read_count`, `write_count`, `delete_count`, `storage/size`).
// - Lê `Empresas` + `Uso/atual` + `Uso/{AAAA-MM}` no Firestore para estimar armazenamento por empresa.
// - Nunca altera dados, nunca cria tarefas agendadas automaticamente e nunca imprime tokens ou e-mails completos.
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import {
  agregarTimeSeriesPorDia,
  calcularProjecaoPicoSecao10,
  estimarArmazenamentoEmpresa,
  METRICAS_FIRESTORE,
} from './lib/cotaCalculo.mjs';
import { caminhoNaUrl, caminhoRelativo, idParaExibir } from './lib/documentos.mjs';
import { PROJETO_HML } from './lib/homologacao.mjs';
import { abrirSessaoDeLeitura, mascararEmail, PROJETO_PRODUCAO } from './lib/leitura.mjs';
import { RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';

const AMBIENTES = { prod: PROJETO_PRODUCAO, hml: PROJETO_HML };
const METRICAS_MONITORING = [
  { tipo: METRICAS_FIRESTORE.leituras, aligner: 'ALIGN_SUM', rotulo: 'leituras' },
  { tipo: METRICAS_FIRESTORE.escritas, aligner: 'ALIGN_SUM', rotulo: 'escritas' },
  { tipo: METRICAS_FIRESTORE.exclusoes, aligner: 'ALIGN_SUM', rotulo: 'exclusoes' },
  { tipo: METRICAS_FIRESTORE.armazenamento, aligner: 'ALIGN_MAX', rotulo: 'armazenamento' },
];

class Recusa extends Error {}

/** Interpreta e valida os argumentos de linha de comando. */
export function interpretarArgumentos(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      options: {
        env: { type: 'string', default: 'prod' },
        dias: { type: 'string', default: '7' },
        json: { type: 'boolean', default: false },
        agendar: { type: 'boolean', default: false },
      },
    });
  } catch (erro) {
    throw new Recusa(erro instanceof Error ? erro.message : String(erro));
  }
  if (parsed.positionals.length > 0) {
    throw new Recusa(`Argumento inesperado: ${parsed.positionals[0]}.`);
  }
  const env = parsed.values.env;
  if (env !== 'prod' && env !== 'hml') {
    throw new Recusa(`--env aceita "prod" ou "hml" (recebido: "${env}").`);
  }
  const diasNum = Number(parsed.values.dias);
  if (!Number.isInteger(diasNum) || diasNum < 1 || diasNum > 30) {
    throw new Recusa(`--dias deve ser um inteiro entre 1 e 30 (recebido: "${parsed.values.dias}").`);
  }
  return {
    env,
    projeto: AMBIENTES[env],
    dias: diasNum,
    json: Boolean(parsed.values.json),
    agendar: Boolean(parsed.values.agendar),
  };
}

/** Gera apenas a sugestão de comando `schtasks` do Windows, sem executar nem criar nada. */
export function sugestaoAgendamentoWindows(raiz = RAIZ_DO_REPOSITORIO, env = 'prod') {
  const sufixoEnv = env === 'hml' ? ' -- --env hml' : '';
  const comando = `schtasks /Create /SC DAILY /TN "CrodilojaMonitorCota" /TR "cmd /c cd /d \\"${raiz}\\" && npm run ops:cota${sufixoEnv}" /ST 22:00`;
  return {
    comando,
    observacao:
      'Nenhuma tarefa foi criada no sistema. Revise o horário/caminho e execute o comando acima manualmente se desejar agendar.',
  };
}

const mascararSeEmail = (texto) => (typeof texto === 'string' && texto.includes('@') ? mascararEmail(texto) : texto);
const inteiro = (campo) => {
  const n = Number(campo?.integerValue ?? campo?.doubleValue ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
};

async function lerColecaoFirestore(sessao, fsBase, caminho, avisos) {
  const documentos = [];
  let pagina = '';
  do {
    const query = pagina ? `?pageSize=300&pageToken=${encodeURIComponent(pagina)}` : '?pageSize=300';
    const r = await sessao.ler('GET', `${fsBase}/documents/${caminhoNaUrl(caminho)}${query}`);
    if (r.status === 404) break;
    if (r.status !== 200) {
      avisos.push(`Firestore (${caminho}): HTTP ${r.status} ${r.json?.error?.message ?? ''}`.trim());
      break;
    }
    documentos.push(...(r.json?.documents ?? []));
    pagina = r.json?.nextPageToken ?? '';
  } while (pagina);
  return documentos;
}

async function consultarTimeSeriesMetrica(sessao, projeto, metrica, inicioIso, fimIso, avisos) {
  const series = [];
  let pagina = '';
  do {
    const params = new URLSearchParams({
      filter: `metric.type="${metrica.tipo}"`,
      'interval.startTime': inicioIso,
      'interval.endTime': fimIso,
      'aggregation.alignmentPeriod': '86400s',
      'aggregation.perSeriesAligner': metrica.aligner,
      pageSize: '1000',
    });
    if (pagina) params.set('pageToken', pagina);
    const url = `https://monitoring.googleapis.com/v3/projects/${projeto}/timeSeries?${params.toString()}`;
    const r = await sessao.ler('GET', url);
    if (r.status === 403 || r.status === 404 || r.status >= 400) {
      const msg = r.json?.error?.message ?? '';
      const motivo =
        r.status === 403 || /disabled|not been used|permission/i.test(msg)
          ? 'API desabilitada ou sem permissão monitoring.timeSeries.list'
          : r.status === 404
            ? 'métrica ou projeto não encontrado'
            : msg || 'erro na consulta';
      avisos.push(`Cloud Monitoring indisponível para ${metrica.rotulo} (HTTP ${r.status}: ${motivo}).`);
      break;
    }
    series.push(...(r.json?.timeSeries ?? []));
    pagina = r.json?.nextPageToken ?? '';
  } while (pagina);
  return series;
}

/** Executa as leituras de cota (Cloud Monitoring + Firestore `Empresas`/`Uso`) em modo somente leitura. */
export async function consultarMonitorDeCota(opcoes = {}) {
  const env = opcoes.env ?? 'prod';
  const projeto = AMBIENTES[env] ?? PROJETO_PRODUCAO;
  const dias = opcoes.dias ?? 7;
  const agora = opcoes.agora ?? new Date();
  const sessao = opcoes.sessao ?? (await abrirSessaoDeLeitura(RAIZ_DO_REPOSITORIO, projeto));
  const avisos = [];

  const inicio = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate() - (dias - 1)));
  const inicioIso = inicio.toISOString();
  const fimIso = agora.toISOString();

  const series = [];
  for (const metrica of METRICAS_MONITORING) {
    const coletadas = await consultarTimeSeriesMetrica(sessao, projeto, metrica, inicioIso, fimIso, avisos);
    series.push(...coletadas);
  }

  const fsBase = `https://firestore.googleapis.com/v1/projects/${projeto}/databases/(default)`;
  const docsEmpresas = await lerColecaoFirestore(sessao, fsBase, 'Empresas', avisos);
  const mesAtual = agora.toISOString().slice(0, 7);

  const empresas = [];
  for (const doc of docsEmpresas) {
    const caminho = caminhoRelativo(doc.name);
    const id = caminho.split('/').pop() ?? '';
    const usoDocs = await lerColecaoFirestore(sessao, fsBase, `Empresas/${id}/Uso`, avisos);
    let atual = { lojas: 0, produtos: 0, depositos: 0, membros: 0, fotos: 0 };
    let vendasTotal = 0;
    let vendasMesAtual = 0;

    for (const u of usoDocs) {
      const uidDoc = caminhoRelativo(u.name).split('/').pop() ?? '';
      const f = u.fields ?? {};
      if (uidDoc === 'atual') {
        atual = {
          lojas: inteiro(f.lojas),
          produtos: inteiro(f.produtos),
          depositos: inteiro(f.depositos),
          membros: inteiro(f.membros),
          fotos: inteiro(f.fotos),
        };
      } else if (/^\d{4}-\d{2}$/.test(uidDoc)) {
        const vendas = inteiro(f.vendas);
        vendasTotal += vendas;
        if (uidDoc === mesAtual) vendasMesAtual += vendas;
      }
    }

    const armazenamentoEstimadoBytes = estimarArmazenamentoEmpresa({ vendas: vendasTotal, fotos: atual.fotos });
    empresas.push({
      id: idParaExibir(id),
      nome: mascararSeEmail(doc.fields?.nome?.stringValue ?? idParaExibir(id)),
      situacao: doc.fields?.situacao?.stringValue ?? '-',
      planoId: doc.fields?.assinatura?.mapValue?.fields?.planoId?.stringValue ?? '-',
      ...atual,
      vendasMesAtual,
      vendasTotal,
      armazenamentoEstimadoBytes,
    });
  }

  const armazenamentoEstimadoTotalBytes = empresas.reduce((acc, e) => acc + e.armazenamentoEstimadoBytes, 0);
  const monitoramento = agregarTimeSeriesPorDia(series, {
    armazenamentoFallbackBytes: armazenamentoEstimadoTotalBytes,
  });

  return {
    env,
    projeto,
    conta: sessao.conta,
    dias,
    consultadoEm: fimIso,
    avisos,
    monitoramento,
    empresas,
    armazenamentoEstimadoTotalBytes,
    projecaoSecao10: calcularProjecaoPicoSecao10(),
  };
}

const pct = (n) => `${n.toFixed(1)}%`;
const mib = (bytes) => `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;

/** Formata o relatório em texto legível para terminal. */
export function formatarRelatorioTexto(relatorio) {
  const linhas = [
    `Monitor de cota Spark — projeto ${relatorio.projeto} (${relatorio.env}) | conta: ${relatorio.conta} | janela: ${relatorio.dias} dia(s)`,
  ];
  if (relatorio.avisos.length > 0) {
    linhas.push('', 'Avisos:');
    for (const a of relatorio.avisos) linhas.push(`  - ${a}`);
  }

  linhas.push('', 'Consumo diário (Cloud Monitoring):');
  if (relatorio.monitoramento.dias.length === 0) {
    linhas.push('  (sem pontos retornados no período)');
  } else {
    for (const d of relatorio.monitoramento.dias) {
      linhas.push(
        `  ${d.dia} | leituras: ${d.leituras.valor} (${pct(d.leituras.percentual)}, ${d.leituras.status}) | escritas: ${d.escritas.valor} (${pct(d.escritas.percentual)}, ${d.escritas.status}) | exclusões: ${d.exclusoes.valor} (${pct(d.exclusoes.percentual)}, ${d.exclusoes.status})`,
      );
    }
    const { pico } = relatorio.monitoramento;
    linhas.push(
      `  Pico no período -> leituras: ${pico.leituras.valor}/${pico.leituras.limite} (${pct(pico.leituras.percentual)}, ${pico.leituras.status}) | escritas: ${pico.escritas.valor}/${pico.escritas.limite} (${pct(pico.escritas.percentual)}, ${pico.escritas.status}) | exclusões: ${pico.exclusoes.valor}/${pico.exclusoes.limite} (${pct(pico.exclusoes.percentual)}, ${pico.exclusoes.status})`,
    );
  }

  const arm = relatorio.monitoramento.armazenamento;
  linhas.push(
    '',
    `Armazenamento (${arm.origem}): ${mib(arm.valor)} de ${mib(arm.limite)} (${pct(arm.percentual)}, ${arm.status})`,
  );

  linhas.push('', `Empresas (${relatorio.empresas.length}):`);
  if (relatorio.empresas.length === 0) {
    linhas.push('  (nenhuma empresa encontrada)');
  } else {
    for (const e of relatorio.empresas) {
      linhas.push(
        `  - ${e.id} (${e.nome}) | plano: ${e.planoId} | situação: ${e.situacao} | lojas: ${e.lojas} | produtos: ${e.produtos} | fotos: ${e.fotos} | vendas mês: ${e.vendasMesAtual} | vendas total: ${e.vendasTotal} | est.: ${mib(e.armazenamentoEstimadoBytes)}`,
      );
    }
  }

  const p = relatorio.projecaoSecao10;
  linhas.push(
    '',
    `Projeção de pico (§10 / DoD-17 <= 40%): leituras ${p.leituras.valor}/${p.leituras.limite} (${pct(p.leituras.percentual)}, ${p.leituras.status}) | escritas ${p.escritas.valor}/${p.escritas.limite} (${pct(p.escritas.percentual)}, ${p.escritas.status}) | exclusões ${p.exclusoes.valor}/${p.exclusoes.limite} (${pct(p.exclusoes.percentual)}, ${p.exclusoes.status}) | DoD-17: ${p.atendeDoD17 ? 'ATENDE' : 'EXCEDE'}`,
  );

  return linhas.join('\n');
}

/** Ponto de entrada programático do CLI. */
export async function executarCota(argv, opcoes = {}) {
  const args = interpretarArgumentos(argv);
  if (args.agendar) {
    const sugestao = sugestaoAgendamentoWindows(opcoes.raiz ?? RAIZ_DO_REPOSITORIO, args.env);
    return {
      modo: /** @type {const} */ ('agendar'),
      json: args.json,
      dados: sugestao,
      texto: `Sugestão de agendamento no Windows (somente exibição):\n${sugestao.comando}\n${sugestao.observacao}`,
    };
  }
  const relatorio = await consultarMonitorDeCota({
    env: args.env,
    dias: args.dias,
    agora: opcoes.agora,
    sessao: opcoes.sessao,
  });
  return {
    modo: /** @type {const} */ ('relatorio'),
    json: args.json,
    dados: relatorio,
    texto: formatarRelatorioTexto(relatorio),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  executarCota(process.argv.slice(2))
    .then((res) => {
      console.log(res.json ? JSON.stringify(res.dados, null, 2) : res.texto);
    })
    .catch((erro) => {
      console.error(erro instanceof Error ? erro.message : String(erro));
      process.exit(1);
    });
}
