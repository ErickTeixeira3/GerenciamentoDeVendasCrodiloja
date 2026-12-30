// Monitor de cota Spark (F9-T08; DoD-17, §10, RSK-01): cálculos puros, lista fechada de leitura e CLI sem rede.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { executarCota, interpretarArgumentos, sugestaoAgendamentoWindows } from './cota.mjs';
import {
  agregarTimeSeriesPorDia,
  BYTES_POR_FOTO,
  BYTES_POR_VENDA,
  calcularPercentual,
  calcularProjecaoPicoSecao10,
  classificarStatusCota,
  estimarArmazenamentoEmpresa,
  LIMITE_ARMAZENAMENTO_BYTES,
  LIMITE_ESCRITAS_DIA,
  LIMITE_EXCLUSOES_DIA,
  LIMITE_LEITURAS_DIA,
  METRICAS_FIRESTORE,
} from './lib/cotaCalculo.mjs';
import { exigirOperacaoDeLeitura, PROJETO_PRODUCAO } from './lib/leitura.mjs';
import { RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';

const SEM_REDE = pathToFileURL(path.join(RAIZ_DO_REPOSITORIO, 'tests', 'suporte', 'sem-rede.mjs')).href;

function rodarCliSemRede(...argumentos: string[]) {
  const r = spawnSync(process.execPath, ['--import', SEM_REDE, 'scripts/ops/cota.mjs', ...argumentos], {
    cwd: RAIZ_DO_REPOSITORIO,
    encoding: 'utf8',
    timeout: 30_000,
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, saida: `${r.stdout}${r.stderr}` };
}

describe('exigirOperacaoDeLeitura: Cloud Monitoring', () => {
  it.each([
    ['GET', `https://monitoring.googleapis.com/v3/projects/${PROJETO_PRODUCAO}/timeSeries`],
    [
      'GET',
      `https://monitoring.googleapis.com/v3/projects/crodiloja-hml/timeSeries?filter=metric.type%3D%22firestore.googleapis.com%2Fdocument%2Fread_count%22`,
    ],
  ])('aceita %s %s', (metodo, url) => {
    expect(() => exigirOperacaoDeLeitura(metodo, url)).not.toThrow();
  });

  it.each([
    ['POST', `https://monitoring.googleapis.com/v3/projects/${PROJETO_PRODUCAO}/timeSeries`],
    ['DELETE', `https://monitoring.googleapis.com/v3/projects/${PROJETO_PRODUCAO}/timeSeries`],
    ['PATCH', `https://monitoring.googleapis.com/v3/projects/${PROJETO_PRODUCAO}/timeSeries`],
    ['GET', `http://monitoring.googleapis.com/v3/projects/${PROJETO_PRODUCAO}/timeSeries`],
    ['GET', `https://monitoring.googleapis.com/v3/projects/${PROJETO_PRODUCAO}/timeSeries#frag`],
    ['GET', `https://monitoring.googleapis.com.exemplo.net/v3/projects/${PROJETO_PRODUCAO}/timeSeries`],
    ['GET', `https://monitoring.googleapis.com/v3/projects/${PROJETO_PRODUCAO}/alertPolicies`],
  ])('recusa %s %s', (metodo, url) => {
    expect(() => exigirOperacaoDeLeitura(metodo, url)).toThrow('Operação recusada (fora da lista de leitura)');
  });
});

describe('cotaCalculo: limites Spark, percentuais e status', () => {
  it('define os limites oficiais do plano Spark', () => {
    expect(LIMITE_LEITURAS_DIA).toBe(50_000);
    expect(LIMITE_ESCRITAS_DIA).toBe(20_000);
    expect(LIMITE_EXCLUSOES_DIA).toBe(20_000);
    expect(LIMITE_ARMAZENAMENTO_BYTES).toBe(1_073_741_824);
  });

  it.each([
    [0, 'ok'],
    [25, 'ok'],
    [40, 'ok'],
    [40.002, 'atencao'],
    [75, 'atencao'],
    [75.002, 'critico'],
    [120, 'critico'],
  ])('classifica %s%% como %s', (pct, esperado) => {
    expect(classificarStatusCota(pct)).toBe(esperado);
  });

  it('calcula percentual exatamente nas fronteiras do limite', () => {
    expect(calcularPercentual(20_000, LIMITE_LEITURAS_DIA)).toBe(40);
    expect(classificarStatusCota(calcularPercentual(20_000, LIMITE_LEITURAS_DIA))).toBe('ok');
    expect(classificarStatusCota(calcularPercentual(20_001, LIMITE_LEITURAS_DIA))).toBe('atencao');
    expect(classificarStatusCota(calcularPercentual(37_500, LIMITE_LEITURAS_DIA))).toBe('atencao');
    expect(classificarStatusCota(calcularPercentual(37_501, LIMITE_LEITURAS_DIA))).toBe('critico');
  });

  it('estima armazenamento por empresa conforme §10 (vendas * 10 KiB + fotos * 300 KiB)', () => {
    expect(estimarArmazenamentoEmpresa({ vendas: 20_000, fotos: 500 })).toBe(
      20_000 * BYTES_POR_VENDA + 500 * BYTES_POR_FOTO,
    );
    expect(estimarArmazenamentoEmpresa()).toBe(0);
  });

  it('comprova projeção de pico do plano §10 <= 40% com o custo medido no emulador (DoD-17, F14-T04)', () => {
    const p = calcularProjecaoPicoSecao10();
    expect(p.detalheLeituras).toEqual({
      abertura: 1_160,
      rankingPdv: 600,
      repercussao: 1_800,
      historico: 3_400,
      filtrosCombinados: 600,
      lucro: 2_400,
      cadastro: 1_670,
      regras: 7_964,
    });
    expect(p.leituras.valor).toBe(19_594);
    expect(p.leituras.percentual).toBeCloseTo(39.188, 5);
    expect(p.leituras.status).toBe('ok');

    expect(p.detalheEscritas).toEqual({ vendas: 1_500, administrativas: 500 });
    expect(p.escritas.valor).toBe(2_000);
    expect(p.escritas.percentual).toBeCloseTo(10, 5);
    expect(p.escritas.status).toBe('ok');

    expect(p.exclusoes.valor).toBe(0);
    expect(p.exclusoes.status).toBe('ok');
    expect(p.atendeDoD17).toBe(true);
  });

  it('a projeção acompanha o volume: o dobro de consultas do histórico passa dos 40%', () => {
    const p = calcularProjecaoPicoSecao10({ consultasDoHistoricoPorAparelho: 20 });
    expect(p.detalheLeituras.historico).toBe(6_800);
    expect(p.leituras.valor).toBe(23_394);
    expect(p.leituras.status).toBe('atencao');
    expect(p.atendeDoD17).toBe(false);
  });

  it('F15-T05.c (AF-63): a folga é de 1 filtro combinado a mais por dia; com 4, passa dos 40%', () => {
    expect(calcularProjecaoPicoSecao10({ filtrosCombinadosPorDia: 3 }).atendeDoD17).toBe(true);
    expect(calcularProjecaoPicoSecao10({ filtrosCombinadosPorDia: 4 })).toMatchObject({
      leituras: { valor: 20_198, status: 'atencao' },
      atendeDoD17: false,
    });
  });

  it('agrega timeSeries por dia e aplica fallback de armazenamento quando storage/size não está disponível', () => {
    const series = [
      {
        metric: { type: METRICAS_FIRESTORE.leituras },
        points: [
          {
            interval: { startTime: '2026-12-16T00:00:00Z', endTime: '2026-12-17T00:00:00Z' },
            value: { int64Value: '15000' },
          },
          {
            interval: { startTime: '2026-12-17T00:00:00Z', endTime: '2026-12-18T00:00:00Z' },
            value: { int64Value: '25000' },
          },
        ],
      },
      {
        metric: { type: METRICAS_FIRESTORE.leituras },
        points: [
          {
            interval: { startTime: '2026-12-17T00:00:00Z', endTime: '2026-12-18T00:00:00Z' },
            value: { int64Value: '13000' },
          },
        ],
      },
      {
        metric: { type: METRICAS_FIRESTORE.escritas },
        points: [
          {
            interval: { startTime: '2026-12-16T00:00:00Z', endTime: '2026-12-17T00:00:00Z' },
            value: { int64Value: '2000' },
          },
        ],
      },
      {
        metric: { type: METRICAS_FIRESTORE.exclusoes },
        points: [
          {
            interval: { startTime: '2026-12-16T00:00:00Z', endTime: '2026-12-17T00:00:00Z' },
            value: { doubleValue: 10 },
          },
        ],
      },
    ];

    const fallback = 1024 * 1024;
    const res = agregarTimeSeriesPorDia(series, { armazenamentoFallbackBytes: fallback });
    expect(res.dias).toHaveLength(2);
    expect(res.dias[0]?.dia).toBe('2026-12-16');
    expect(res.dias[0]?.leituras.valor).toBe(15_000);
    expect(res.dias[0]?.leituras.status).toBe('ok');
    expect(res.dias[1]?.dia).toBe('2026-12-17');
    expect(res.dias[1]?.leituras.valor).toBe(38_000);
    expect(res.dias[1]?.leituras.status).toBe('critico');
    expect(res.pico.leituras.valor).toBe(38_000);
    expect(res.pico.escritas.valor).toBe(2_000);
    expect(res.pico.exclusoes.valor).toBe(10);
    expect(res.armazenamento.origem).toBe('estimado');
    expect(res.armazenamento.bytes).toBe(fallback);

    const comStorage = agregarTimeSeriesPorDia(
      [
        ...series,
        {
          metric: { type: METRICAS_FIRESTORE.armazenamento },
          points: [{ interval: { endTime: '2026-12-17T12:00:00Z' }, value: { int64Value: '536870912' } }],
        },
      ],
      { armazenamentoFallbackBytes: fallback },
    );
    expect(comStorage.armazenamento.origem).toBe('monitoring');
    expect(comStorage.armazenamento.bytes).toBe(536_870_912);
    expect(comStorage.armazenamento.percentual).toBe(50);
    expect(comStorage.armazenamento.status).toBe('atencao');
  });
});

describe('cota CLI: parâmetros e execução isolada', () => {
  it('valida flags --env e --dias', () => {
    expect(interpretarArgumentos([])).toEqual({
      env: 'prod',
      projeto: PROJETO_PRODUCAO,
      dias: 7,
      json: false,
      agendar: false,
    });
    expect(interpretarArgumentos(['--env', 'hml', '--dias', '14', '--json'])).toEqual({
      env: 'hml',
      projeto: 'crodiloja-hml',
      dias: 14,
      json: true,
      agendar: false,
    });
    expect(() => interpretarArgumentos(['--env', 'staging'])).toThrow('--env aceita "prod" ou "hml"');
    expect(() => interpretarArgumentos(['--dias', '0'])).toThrow('--dias deve ser um inteiro entre 1 e 30');
    expect(() => interpretarArgumentos(['--dias', '31'])).toThrow('--dias deve ser um inteiro entre 1 e 30');
  });

  it('--agendar apenas imprime sugestão schtasks sem acessar a rede (rede bloqueada)', () => {
    const r = rodarCliSemRede('--agendar');
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('schtasks /Create');
    expect(r.stdout).toContain('Nenhuma tarefa foi criada');

    const rJson = rodarCliSemRede('--agendar', '--json');
    expect(rJson.status).toBe(0);
    const parsed = JSON.parse(rJson.stdout);
    expect(parsed.comando).toContain('schtasks /Create');
    expect(sugestaoAgendamentoWindows('C:\\repo', 'hml').comando).toContain('--env hml');
  });

  it('recusa parâmetros inválidos no CLI sem stack trace', () => {
    const r = rodarCliSemRede('--dias', '99');
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('--dias deve ser um inteiro entre 1 e 30');
    expect(r.stderr).not.toContain('at ');
  });

  function docEmpresa(id: string, nome: string, planoId = 'interno') {
    return {
      name: `projects/${PROJETO_PRODUCAO}/databases/(default)/documents/Empresas/${id}`,
      fields: {
        nome: { stringValue: nome },
        situacao: { stringValue: 'ativa' },
        assinatura: { mapValue: { fields: { planoId: { stringValue: planoId } } } },
      },
    };
  }

  function serieDia(tipo: string, valor: string) {
    return {
      timeSeries: [
        {
          metric: { type: tipo },
          points: [
            {
              interval: { startTime: '2026-12-17T00:00:00Z', endTime: '2026-12-18T00:00:00Z' },
              value: { int64Value: valor },
            },
          ],
        },
      ],
    };
  }

  it('trata 403/404 do Cloud Monitoring com aviso claro e calcula fallback de armazenamento via Uso', async () => {
    const chamadas: Array<{ metodo: string; url: string }> = [];
    const sessaoFake = {
      projeto: PROJETO_PRODUCAO,
      conta: 'eri…',
      async ler(metodo: string, url: string) {
        exigirOperacaoDeLeitura(metodo, url);
        chamadas.push({ metodo, url });
        if (url.startsWith('https://monitoring.googleapis.com/')) {
          return url.includes('read_count')
            ? { status: 403, json: { error: { message: 'Cloud Monitoring API has not been used in project' } } }
            : { status: 404, json: { error: { message: 'Not found' } } };
        }
        if (url.endsWith('/documents/Empresas?pageSize=300')) {
          return { status: 200, json: { documents: [docEmpresa('crodiloja', 'Crodiloja')] } };
        }
        if (url.endsWith('/documents/Empresas/crodiloja/Uso?pageSize=300')) {
          return {
            status: 200,
            json: {
              documents: [
                {
                  name: `projects/${PROJETO_PRODUCAO}/databases/(default)/documents/Empresas/crodiloja/Uso/atual`,
                  fields: {
                    lojas: { integerValue: '1' },
                    produtos: { integerValue: '120' },
                    depositos: { integerValue: '2' },
                    membros: { integerValue: '3' },
                    fotos: { integerValue: '40' },
                  },
                },
                {
                  name: `projects/${PROJETO_PRODUCAO}/databases/(default)/documents/Empresas/crodiloja/Uso/2026-12`,
                  fields: { vendas: { integerValue: '250' } },
                },
                {
                  name: `projects/${PROJETO_PRODUCAO}/databases/(default)/documents/Empresas/crodiloja/Uso/2026-11`,
                  fields: { vendas: { integerValue: '150' } },
                },
              ],
            },
          };
        }
        return { status: 404, json: null };
      },
    };

    const res = await executarCota(['--dias', '7'], { sessao: sessaoFake, agora: new Date('2026-12-17T18:00:00Z') });

    expect(chamadas.every((c) => c.metodo === 'GET')).toBe(true);
    expect(res.modo).toBe('relatorio');
    if (res.modo !== 'relatorio') throw new Error('Esperado modo relatorio');
    expect(res.dados.avisos.length).toBeGreaterThanOrEqual(4);
    expect(res.dados.avisos[0]).toContain('HTTP 403');
    expect(res.dados.empresas).toHaveLength(1);
    expect(res.dados.empresas[0]).toMatchObject({
      id: 'crodiloja',
      nome: 'Crodiloja',
      fotos: 40,
      vendasMesAtual: 250,
      vendasTotal: 400,
      armazenamentoEstimadoBytes: 400 * BYTES_POR_VENDA + 40 * BYTES_POR_FOTO,
    });
    expect(res.dados.monitoramento.armazenamento.origem).toBe('estimado');
    expect(res.dados.projecaoSecao10.atendeDoD17).toBe(true);
    expect(res.texto).toContain('Avisos:');
    expect(res.texto).toContain('ATENDE');
  });

  it('agrega métricas de Cloud Monitoring + Firestore e mascara e-mails no relatório', async () => {
    const sessaoFake = {
      projeto: PROJETO_PRODUCAO,
      conta: 'eri…',
      async ler(metodo: string, url: string) {
        exigirOperacaoDeLeitura(metodo, url);
        if (url.includes('read_count')) return { status: 200, json: serieDia(METRICAS_FIRESTORE.leituras, '12300') };
        if (url.includes('write_count')) return { status: 200, json: serieDia(METRICAS_FIRESTORE.escritas, '2300') };
        if (url.includes('delete_count')) return { status: 200, json: { timeSeries: [] } };
        if (url.endsWith('/documents/Empresas?pageSize=300')) {
          return {
            status: 200,
            json: { documents: [docEmpresa('fulano@exemplo.com', 'fulano@exemplo.com', 'basico')] },
          };
        }
        return { status: 404, json: null };
      },
    };

    const res = await executarCota(['--dias', '1', '--json'], {
      sessao: sessaoFake,
      agora: new Date('2026-12-17T18:00:00Z'),
    });

    expect(res.json).toBe(true);
    expect(res.modo).toBe('relatorio');
    if (res.modo !== 'relatorio') throw new Error('Esperado modo relatorio');
    expect(res.dados.monitoramento.pico.leituras.valor).toBe(12_300);
    expect(res.dados.monitoramento.pico.escritas.valor).toBe(2_300);
    expect(res.dados.empresas[0]).toMatchObject({ id: 'ful…', nome: 'ful…' });
    expect(res.texto).not.toContain('fulano@exemplo.com');
    expect(JSON.stringify(res.dados)).not.toContain('fulano@exemplo.com');
  });
});
