// Travas do `npm run migrate` e do `audit:*` (F6-T04), com a rede bloqueada (R-0017): se uma trava falhar, o script
// para no bloqueio em vez de alcançar a produção ou o emulador. A maior parte roda no próprio processo, com o `fetch`
// bloqueado; dois casos rodam o script de verdade com `tests/suporte/sem-rede.mjs`. Só backups sintéticos, em pastas
// temporárias; nenhum caso passa por todas as travas da produção.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { principal as auditarNoProcesso } from '../audit/auditar';
import { criarBackupSintetico } from '../../tests/suporte/backupSintetico';
import { docRest } from '../../tests/suporte/firestoreRest';
import { apagarPastaTemporaria, pastaTemporaria } from '../../tests/suporte/pastaTemporaria';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { principal as migrarNoProcesso } from './migrar';

const PRODUCAO = 'crodiloja-599eb';
const SEM_REDE = pathToFileURL(path.join(RAIZ_DO_REPOSITORIO, 'tests', 'suporte', 'sem-rede.mjs')).href;
const minutosAtras = (minutos: number) => new Date(Date.now() - minutos * 60_000).toISOString();

function rodar(script: string, ...argumentos: string[]) {
  const r = spawnSync(process.execPath, ['--import', SEM_REDE, 'scripts/modelo/executar.mjs', script, ...argumentos], {
    cwd: RAIZ_DO_REPOSITORIO,
    encoding: 'utf8',
    env: { ...process.env, CRODILOJA_EMU_INSTANCIA: '0', CRODILOJA_EMU_PROJETO: 'demo-crodiloja' },
    timeout: 60_000,
  });
  return { status: r.status, saida: `${r.stdout}${r.stderr}` };
}

/** No próprio processo: a saída do console e o código devolvido. */
async function noProcesso(principal: (a: string[]) => Promise<number>, ...argumentos: string[]) {
  const linhas: string[] = [];
  const guardar = (...x: unknown[]) => void linhas.push(x.map(String).join(' '));
  vi.spyOn(console, 'log').mockImplementation(guardar);
  vi.spyOn(console, 'error').mockImplementation(guardar);
  const status = await principal(argumentos);
  return { status, saida: linhas.join('\n') };
}
const migrar = (...a: string[]) => noProcesso(migrarNoProcesso, ...a);
const auditar = (...a: string[]) => noProcesso(auditarNoProcesso, ...a);
beforeEach(() => {
  vi.stubGlobal('fetch', async () => {
    throw new Error('REDE BLOQUEADA NO TESTE');
  });
  vi.stubEnv('CRODILOJA_EMU_INSTANCIA', '0');
  vi.stubEnv('CRODILOJA_EMU_PROJETO', 'demo-crodiloja');
});

// Os dois casos com o script de verdade sobem o Node e o carregador de TypeScript do Vite: bem mais que 5 s.
vi.setConfig({ testTimeout: 120_000 });

let temporaria = '';
const b: Record<string, string> = {};
beforeAll(() => {
  temporaria = pastaTemporaria();
  b.velho = criarBackupSintetico(path.join(temporaria, 'velho'), { projeto: PRODUCAO, fim: minutosAtras(61) });
  b.outro = criarBackupSintetico(path.join(temporaria, 'outro'), { projeto: 'demo-sintetico', fim: minutosAtras(1) });
  b.recente = criarBackupSintetico(path.join(temporaria, 'recente'), { projeto: PRODUCAO, fim: minutosAtras(1) });
  const contador = { ultimaOperacao: { stringValue: 'a1' }, schemaVersao: { integerValue: '2' } };
  b.v2 = criarBackupSintetico(path.join(temporaria, 'v2'), {
    projeto: PRODUCAO,
    rest: {
      'Empresas/e1/Uso': [
        docRest('Empresas/e1/Uso/2026-12', '2026-12-01T12:00:00Z', { ...contador, vendas: { integerValue: '3' } }),
      ],
    },
  });
});
afterAll(() => apagarPastaTemporaria(temporaria));

describe('migrate: parâmetros, antes da rede', () => {
  it.each([
    [
      'ambiente desconhecido',
      ['--env', 'nuvem', '--empresa', 'crodiloja'],
      '--env aceita "emulator", "hml" ou "prod".',
    ],
    ['sem empresa', [], 'Informe a empresa: --empresa <empresaId>.'],
    ['empresa desconhecida', ['--empresa', 'outra'], 'outra'],
    ['duas origens', ['--empresa', 'crodiloja', '--origem-semente', 'a', '--origem-backup', 'b'], 'um dos dois'],
    [
      'semente na produção',
      ['--env', 'prod', '--empresa', 'crodiloja', '--origem-semente', 'a'],
      'A semente nunca vai para a produção.',
    ],
    ['desfazer com apply', ['--empresa', 'crodiloja', '--desfazer', 'x', '--apply'], '--desfazer não se combina'],
    ['migração desconhecida', ['--empresa', 'crodiloja', '--migracoes', 'M099'], 'M099'],
  ])('recusa %s', async (_, argumentos, mensagem) => {
    const r = await migrar(...argumentos);
    expect(r.saida).toContain(mensagem);
    expect(r.saida).not.toContain('REDE BLOQUEADA');
    expect(r.status).toBe(1);
  });
});

describe('migrate: a trava da produção (a mesma do ops:restaurar)', () => {
  it('sem --backup-antes (o script de verdade, sem rede)', () => {
    const r = rodar('scripts/migrations/migrar.ts', '--env', 'prod', '--empresa', 'crodiloja');
    expect(r.saida).toContain('Na produção, informe --backup-antes <pasta>');
    expect(r.status).toBe(1);
  });

  it('com um backup velho ou de outro projeto', async () => {
    expect((await migrar('--env', 'prod', '--empresa', 'crodiloja', '--backup-antes', b.velho!)).saida).toContain(
      'Faça outro: o limite é 60.',
    );
    expect((await migrar('--env', 'prod', '--empresa', 'crodiloja', '--backup-antes', b.outro!)).saida).toContain(
      'O --backup-antes precisa ser um backup completo da produção, sem falhas.',
    );
  });

  it('com a origem de outro projeto', async () => {
    const r = await migrar(
      '--env',
      'prod',
      '--empresa',
      'crodiloja',
      '--origem-backup',
      b.outro!,
      '--backup-antes',
      b.recente!,
    );
    expect(r.saida).toContain('o --origem-backup precisa ser um backup da produção');
    expect(r.status).toBe(1);
  });
});

describe('migrate e audit: sem rede, param no bloqueio', () => {
  it('o emulador não é alcançado', async () => {
    const r = await migrar('--empresa', 'crodiloja');
    expect(r.saida).toContain('não responde');
    expect(r.status).toBe(1);
  });

  it('audit: comando desconhecido e --apply fora do recalcular', async () => {
    expect((await auditar('tudo')).saida).toContain('Use um destes comandos');
    expect((await auditar('schema', '--apply')).saida).toContain('--apply só vale no recalcular');
  });

  it('audit sobre um backup local (o script de verdade, sem rede)', () => {
    const r = rodar('scripts/audit/auditar.ts', 'schema', '--backup', b.v2!);
    expect(r.saida).toContain('audit:schema: ok.');
    expect(r.status).toBe(0);
  });

  it('audit sem nada para conferir falha, em vez de dizer "ok" (F15-T02, AF-36)', async () => {
    for (const comando of ['schema', 'invariantes', 'recalcular']) {
      const r = await auditar(comando, '--backup', b.recente!);
      expect(r.saida).toContain('na origem: nada foi conferido.');
      expect(r.status).toBe(1);
    }
  });
});
