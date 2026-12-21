// Recálculo na homologação e na produção (F11-T06.b; RSK-18; D-78): as travas e o plano, com a rede bloqueada
// (R-0017) e só backups sintéticos (o resultado das migrações sobre a raiz sintética), em pastas temporárias. O destino
// é falso: guarda as escritas e passa cada lote pela trava da restauração, como o destino de verdade faz.
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { criarBackupSintetico } from '../../../tests/suporte/backupSintetico';
import { apagarPastaTemporaria, pastaTemporaria } from '../../../tests/suporte/pastaTemporaria';
import { raizSintetica } from '../../../tests/suporte/raizSintetica';
import { exigirEscritaDeRestauracao, raizDaApi } from '../../ops/lib/escrita.mjs';
import { criarContexto } from '../../migrations/lib/contexto';
import { configDaEmpresa } from '../../migrations/lib/empresas';
import { juntarGerados } from '../../migrations/lib/plano';
import { codificarCampos, type Documento } from '../../migrations/lib/valores';
import { MIGRACOES } from '../../migrations/migracoes/index';
import { principal as auditarNoProcesso } from '../auditar';
import {
  recalcularNaNuvem,
  type AmbienteNaNuvem,
  type DestinoDoRecalculo,
  type OpcoesDoRecalculoNaNuvem,
} from './recalculoNaNuvem';

const PRODUCAO = 'crodiloja-599eb';
const HML = 'crodiloja-hml';
const RESUMO = 'Empresas/crodiloja/Lojas/principal/Resumos/2026-11-05';
const GRAVADO_EM = '2026-12-18T14:00:00.123456Z';
const minutosAtras = (minutos: number) => new Date(Date.now() - minutos * 60_000).toISOString();

/** O resultado das migrações, com um resumo como o app anterior o gravava: `schemaVersao` 2, sem o "sem regra". */
function estadoComUmResumoV2(): Map<string, Documento> {
  const ctx = criarContexto(raizSintetica(), configDaEmpresa('crodiloja'));
  const gerados = juntarGerados(MIGRACOES.map((m) => ({ id: m.id, resultado: m.gerar(ctx) })));
  const estado = new Map([...gerados].map(([c, g]) => [c, { ...g.dados }]));
  const tirar = (f: unknown) => {
    const { semRegraCentavos: _s, ...resto } = f as Documento;
    return resto;
  };
  const { semRegraCentavos: _total, ...v2 } = estado.get(RESUMO)!;
  for (const m of ['porOrigem', 'porEdicao', 'porPagamento', 'porCategoria', 'porColecao', 'porVendedor'])
    if (v2[m]) v2[m] = Object.fromEntries(Object.entries(v2[m] as Documento).map(([k, f]) => [k, tirar(f)]));
  estado.set(RESUMO, {
    ...v2,
    schemaVersao: 2,
    semCategoria: tirar(v2['semCategoria']),
    semColecao: tirar(v2['semColecao']),
  });
  return estado;
}

/** O estado no formato REST do backup, por coleção, com o mesmo `updateTime` em todos. */
function comoRest(projeto: string, estado: Map<string, Documento>): Record<string, object[]> {
  const porColecao: Record<string, object[]> = {};
  for (const [caminho, dados] of estado)
    (porColecao[caminho.slice(0, caminho.lastIndexOf('/'))] ??= []).push({
      name: `projects/${projeto}/databases/(default)/documents/${caminho}`,
      fields: codificarCampos(dados),
      createTime: GRAVADO_EM,
      updateTime: GRAVADO_EM,
    });
  return porColecao;
}

function destinoFalso(projeto: string) {
  const lotes: Array<Array<{ update: { name: string; fields: Record<string, unknown> }; currentDocument: unknown }>> =
    [];
  const raiz = raizDaApi(projeto);
  const destino: DestinoDoRecalculo = {
    tipo: projeto === PRODUCAO ? 'producao' : 'hml',
    projeto,
    raiz,
    descricao: `destino falso ${projeto}`,
    async gravar(writes, permitidos) {
      const url = `${raiz}/documents:commit`;
      exigirEscritaDeRestauracao({ metodo: 'POST', url, corpo: { writes }, projeto, raiz, permitidos });
      lotes.push(writes as (typeof lotes)[number]);
      return { status: 200, json: {} };
    },
  };
  return { destino, lotes };
}

let temporaria = '';
const b: Record<string, string> = {};
beforeAll(() => {
  temporaria = pastaTemporaria();
  const rest = comoRest(PRODUCAO, estadoComUmResumoV2());
  b.recente = criarBackupSintetico(path.join(temporaria, 'recente'), {
    projeto: PRODUCAO,
    fim: minutosAtras(1),
    colecoes: {},
    rest,
  });
  b.velho = criarBackupSintetico(path.join(temporaria, 'velho'), {
    projeto: PRODUCAO,
    fim: minutosAtras(61),
    colecoes: {},
    rest,
  });
});
afterAll(() => apagarPastaTemporaria(temporaria));
beforeEach(() => {
  vi.stubGlobal('fetch', async () => {
    throw new Error('REDE BLOQUEADA NO TESTE');
  });
});

async function recalcular(ambiente: AmbienteNaNuvem, extras: Partial<OpcoesDoRecalculoNaNuvem> = {}) {
  const linhas: string[] = [];
  const falso = destinoFalso(ambiente === 'prod' ? PRODUCAO : HML);
  const abrirDestino = vi.fn<OpcoesDoRecalculoNaNuvem['abrirDestino']>(async () => falso.destino);
  const lerDestino = vi.fn<OpcoesDoRecalculoNaNuvem['lerDestino']>(async () => {
    const estado = estadoComUmResumoV2();
    return { docs: estado, atualizacoes: new Map([...estado.keys()].map((c) => [c, GRAVADO_EM])) };
  });
  const executar = () =>
    recalcularNaNuvem({
      ambiente,
      aplicar: false,
      abrirDestino,
      lerDestino,
      log: (l) => void linhas.push(l),
      agora: new Date('2026-12-21T12:00:00Z'),
      ...extras,
    });
  const codigo = () => /Código de confirmação: (\w+)/.exec(linhas.join('\n'))?.[1] ?? '';
  return { executar, linhas, lotes: falso.lotes, abrirDestino, lerDestino, codigo };
}

describe('audit:recalcular na produção (F11-T06.b)', () => {
  it('exige um --backup-antes completo e recente, antes de abrir o destino', async () => {
    const sem = await recalcular('prod');
    await expect(sem.executar()).rejects.toThrow('Na produção, informe --backup-antes');
    const velho = await recalcular('prod', { backupAntes: b.velho! });
    await expect(velho.executar()).rejects.toThrow('O --backup-antes tem 61 minutos');
    expect(sem.abrirDestino).not.toHaveBeenCalled();
    expect(velho.abrirDestino).not.toHaveBeenCalled();
  });

  it('simula pelo backup, sem abrir a produção: o resumo da versão 2 e o código', async () => {
    const r = await recalcular('prod', { backupAntes: b.recente! });
    expect(await r.executar()).toBe(0);
    const saida = r.linhas.join('\n');
    expect(saida).toContain('1 contador(es) diferente(s) do recálculo');
    expect(saida).toContain(`${RESUMO} (sobrescrever, schemaVersao 3)`);
    expect(saida).toContain('Simulação: nada foi gravado.');
    expect(r.codigo()).toMatch(/^[0-9A-F]{8}$/);
    expect(r.abrirDestino).not.toHaveBeenCalled();
    expect(r.lerDestino).not.toHaveBeenCalled();
  });

  it('grava só com o código da simulação: um lote, com o updateTime do backup como pré-condição', async () => {
    const simulacao = await recalcular('prod', { backupAntes: b.recente! });
    await simulacao.executar();
    const errado = await recalcular('prod', { backupAntes: b.recente!, aplicar: true, confirmar: 'ABCD1234' });
    await expect(errado.executar()).rejects.toThrow('não confere com o desta simulação');
    expect(errado.lotes).toEqual([]);

    const certo = await recalcular('prod', { backupAntes: b.recente!, aplicar: true, confirmar: simulacao.codigo() });
    expect(await certo.executar()).toBe(0);
    expect(certo.lotes).toHaveLength(1);
    const [[escrita]] = certo.lotes as [[(typeof certo.lotes)[number][number]]];
    expect(escrita.update.name).toBe(`projects/${PRODUCAO}/databases/(default)/documents/${RESUMO}`);
    expect(escrita.currentDocument).toEqual({ updateTime: GRAVADO_EM });
    expect(escrita.update.fields['schemaVersao']).toEqual({ integerValue: '3' });
    expect(escrita.update.fields).toHaveProperty('semRegraCentavos');
    expect(certo.linhas.join('\n')).toContain('Gravados: 1 documento(s).');
  });
});

describe('audit:recalcular na homologação (F11-T06.b)', () => {
  it('lê a própria homologação, recusa o --backup-antes e grava com o código', async () => {
    const comBackup = await recalcular('hml', { backupAntes: b.recente! });
    await expect(comBackup.executar()).rejects.toThrow('O --backup-antes é da produção');
    const simulacao = await recalcular('hml');
    await simulacao.executar();
    expect(simulacao.lerDestino).toHaveBeenCalledOnce();
    const certo = await recalcular('hml', { aplicar: true, confirmar: simulacao.codigo() });
    expect(await certo.executar()).toBe(0);
    expect(certo.lotes.flat().map((e) => e.update.name)).toEqual([
      `projects/${HML}/databases/(default)/documents/${RESUMO}`,
    ]);
  });
});

describe('audit:recalcular: as opções novas, antes da rede', () => {
  async function auditar(...argumentos: string[]) {
    const linhas: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((...x: unknown[]) => void linhas.push(x.map(String).join(' ')));
    vi.spyOn(console, 'log').mockImplementation((...x: unknown[]) => void linhas.push(x.map(String).join(' ')));
    const status = await auditarNoProcesso(argumentos);
    return { status, saida: linhas.join('\n') };
  }
  it('--env só no recalcular e sem --backup; só hml ou prod; --confirmar e --backup-antes só com --env', async () => {
    expect((await auditar('schema', '--env', 'prod')).saida).toContain('--env só vale no recalcular');
    expect((await auditar('recalcular', '--env', 'prod', '--backup', b.recente!)).saida).toContain(
      '--env só vale no recalcular',
    );
    expect((await auditar('recalcular', '--env', 'emulator')).saida).toContain('--env: use hml ou prod');
    expect((await auditar('recalcular', '--confirmar', 'ABCD1234')).saida).toContain('só valem com --env');
    const r = await auditar('recalcular', '--env', 'prod');
    expect(r.status).toBe(1);
    expect(r.saida).toContain('Na produção, informe --backup-antes');
  });
});
