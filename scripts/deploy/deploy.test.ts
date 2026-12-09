// Travas do deploy (F0-T11). Os scripts rodam com a rede bloqueada, também nos processos filhos
// (NODE_OPTIONS), e nenhum caso passa um código de confirmação válido.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import {
  ALVOS,
  ambiente,
  codigoDoDeploy,
  lerAlvos,
  mascararEmails,
  modoDoBuild,
  motivoParaBarrar,
} from './lib/deploy.mjs';

const PRODUCAO = 'crodiloja-599eb';
const SEM_REDE = pathToFileURL(path.join(RAIZ_DO_REPOSITORIO, 'tests', 'suporte', 'sem-rede.mjs')).href;

function rodar(script: string, argumentos: string[], env: Record<string, string> = {}) {
  const limpo = { ...process.env };
  delete limpo.CRODILOJA_DEPLOY_PROD;
  const r = spawnSync(process.execPath, ['--import', SEM_REDE, path.join('scripts', 'deploy', script), ...argumentos], {
    cwd: RAIZ_DO_REPOSITORIO,
    encoding: 'utf8',
    env: { ...limpo, NODE_OPTIONS: `--import ${SEM_REDE}`, ...env },
    timeout: 30_000,
  });
  return { status: r.status, saida: `${r.stdout}${r.stderr}` };
}

describe('regras do deploy', () => {
  it('modo do build por projeto; projeto desconhecido é recusado', () => {
    expect(modoDoBuild('crodiloja-hml')).toBe('hml');
    expect(modoDoBuild(PRODUCAO)).toBe('production');
    expect(() => modoDoBuild('demo-crodiloja')).toThrow(/sem deploy configurado/);
    expect(() => modoDoBuild(undefined)).toThrow(/sem deploy configurado/);
  });

  it('ambientes: só hml e producao; a produção exige confirmação', () => {
    expect(ambiente('hml').confirmacao).toBe(false);
    expect(ambiente('producao')).toMatchObject({ projeto: PRODUCAO, confirmacao: true });
    expect(() => ambiente('toString')).toThrow(/hml.*producao/);
    expect(() => ambiente('')).toThrow(/hml.*producao/);
  });

  it('alvos: padrão são todos; --so filtra, ordena e recusa o desconhecido', () => {
    expect(lerAlvos(undefined)).toEqual([...ALVOS]);
    expect(lerAlvos('firestore:rules,hosting')).toEqual(['hosting', 'firestore:rules']);
    expect(() => lerAlvos('hosting,functions')).toThrow(/functions/);
    expect(() => lerAlvos('')).toThrow(/--so aceita/);
  });

  it('o código muda com o commit e com os alvos', () => {
    const base = { projeto: PRODUCAO, commit: 'a'.repeat(40), alvos: ['hosting'] };
    const c = codigoDoDeploy(base);
    expect(c).toMatch(/^[0-9A-F]{8}$/);
    expect(codigoDoDeploy({ ...base })).toBe(c);
    expect(codigoDoDeploy({ ...base, commit: 'b'.repeat(40) })).not.toBe(c);
    expect(codigoDoDeploy({ ...base, alvos: ['hosting', 'firestore:rules'] })).not.toBe(c);
  });

  it('predeploy: a produção só passa com a confirmação do commit atual e a cópia limpa', () => {
    const commit = 'c'.repeat(40);
    expect(motivoParaBarrar({ projeto: 'crodiloja-hml', commit, sujo: true, confirmado: undefined })).toBeNull();
    expect(motivoParaBarrar({ projeto: PRODUCAO, commit, sujo: false, confirmado: undefined })).toMatch(/deploy:prod/);
    expect(motivoParaBarrar({ projeto: PRODUCAO, commit, sujo: false, confirmado: 'd'.repeat(40) })).toMatch(
      /deploy:prod/,
    );
    expect(motivoParaBarrar({ projeto: PRODUCAO, commit, sujo: true, confirmado: commit })).toMatch(/não commitadas/);
    expect(motivoParaBarrar({ projeto: PRODUCAO, commit, sujo: false, confirmado: commit })).toBeNull();
  });

  it('mascara e-mails na saída', () => {
    expect(mascararEmails('Logged in as fulano.tal@exemplo.com.br ok')).toBe('Logged in as ful… ok');
  });
});

describe('scripts do deploy', () => {
  it('deploy:prod sem --confirmar aborta sem publicar', () => {
    const r = rodar('publicar.mjs', ['producao']);
    expect(r.status).toBe(1);
    expect(r.saida).toMatch(/Nada foi publicado/);
    expect(r.saida).not.toMatch(/REDE BLOQUEADA|Deploying/);
  });

  it('deploy:prod com código errado aborta sem publicar', () => {
    const r = rodar('publicar.mjs', ['producao', '--confirmar', '00000000']);
    expect(r.status).toBe(1);
    expect(r.saida).toMatch(/Nada foi publicado/);
    expect(r.saida).not.toMatch(/REDE BLOQUEADA|Deploying/);
  });

  it('ambiente e alvo desconhecidos abortam', () => {
    expect(rodar('publicar.mjs', ['staging']).saida).toMatch(/"hml" ou "producao".*Nada foi publicado/s);
    expect(rodar('publicar.mjs', ['hml', '--so', 'functions']).saida).toMatch(/functions.*Nada foi publicado/s);
  });

  it('predeploy barra a produção sem confirmação e o projeto desconhecido, sem rodar o build', () => {
    for (const projeto of [PRODUCAO, 'demo-crodiloja']) {
      for (const alvo of ['firestore', 'hosting']) {
        const r = rodar('predeploy.mjs', [alvo], { GCLOUD_PROJECT: projeto });
        expect(r.status).toBe(1);
        expect(r.saida).toMatch(/Deploy barrado/);
        expect(r.saida).not.toMatch(/Build no modo/);
      }
    }
  });
});
