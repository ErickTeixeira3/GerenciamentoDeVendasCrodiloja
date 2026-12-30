// As recusas do `backup:prod` (F15-T02), rodando o script de verdade com a rede bloqueada e só backups sintéticos
// (R-0017). Todas vêm antes da credencial e da rede. O que ele lê está em `lib/arvore.test.ts`.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { criarBackupSintetico } from '../../tests/suporte/backupSintetico';
import { apagarPastaTemporaria, pastaTemporaria } from '../../tests/suporte/pastaTemporaria';
import { RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';

const PRODUCAO = 'crodiloja-599eb';
const SEM_REDE = pathToFileURL(path.join(RAIZ_DO_REPOSITORIO, 'tests', 'suporte', 'sem-rede.mjs')).href;

let temporaria = '';
let vazia = '';
const b: Record<string, string> = {};
beforeAll(() => {
  temporaria = pastaTemporaria();
  vazia = path.join(temporaria, 'backups');
  fs.mkdirSync(vazia);
  const criar = (nome: string, opcoes: Parameters<typeof criarBackupSintetico>[1]) => {
    b[nome] = criarBackupSintetico(path.join(temporaria, nome), opcoes);
  };
  criar('outroProjeto', { projeto: 'demo-sintetico' });
  criar('comFalhas', { projeto: PRODUCAO, falhas: ['Vendas: HTTP 500'] });
  criar('semSubcolecoes', { projeto: PRODUCAO, subcolecoes: null });
  criar('semManifesto', { projeto: PRODUCAO, comManifesto: false });
  criar('deUmaEmpresa', { projeto: PRODUCAO, empresa: 'crodiloja' });
});
afterAll(() => apagarPastaTemporaria(temporaria));

function backup(...argumentos: string[]) {
  const r = spawnSync(process.execPath, ['--import', SEM_REDE, 'scripts/ops/backup-prod.mjs', ...argumentos], {
    cwd: RAIZ_DO_REPOSITORIO,
    encoding: 'utf8',
    env: { ...process.env, CRODILOJA_BACKUPS: vazia },
    timeout: 30_000,
  });
  return { status: r.status, saida: `${r.stdout}${r.stderr}` };
}

describe('backup:prod: recusas antes da rede', () => {
  it.each([
    ['--base sem --incremental', () => ['--base', 'x'], '--base só vale com --incremental.'],
    ['empresa inválida', () => ['--empresa', 'a/b'], '--empresa: id inválido.'],
    ['rótulo inválido', () => ['--rotulo', '../fora'], 'O rótulo aceita só letras minúsculas'],
    ['incremental sem nenhum backup', () => ['--incremental'], 'faça um completo antes'],
    ['base de outro projeto', () => ['--incremental', '--base', b.outroProjeto!], 'é do projeto demo-sintetico'],
    ['base com falhas', () => ['--incremental', '--base', b.comFalhas!], 'teve leituras com falha'],
    ['base sem subcoleções', () => ['--incremental', '--base', b.semSubcolecoes!], 'não consultou subcoleções'],
    ['base sem manifesto', () => ['--incremental', '--base', b.semManifesto!], 'não tem manifesto.json'],
    [
      'base de uma empresa só para um incremental de todas',
      () => ['--incremental', '--base', b.deUmaEmpresa!],
      'é só da empresa crodiloja',
    ],
    [
      'base de outra empresa',
      () => ['--incremental', '--empresa', 'outra', '--base', b.deUmaEmpresa!],
      'é só da empresa crodiloja',
    ],
  ])('%s', (_, argumentos, mensagem) => {
    const r = backup(...argumentos());
    expect(r.saida).toContain(mensagem);
    expect(r.status).toBe(1);
    expect(fs.readdirSync(vazia)).toEqual([]);
  });
});
