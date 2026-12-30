// Travas do `ops:restaurar` (F0-T03, R-0017), rodando o script de verdade.
//
// Regras destes testes (lição do R-0017):
// - só backups sintéticos, em pastas temporárias; nunca um backup real;
// - o script roda com a rede bloqueada (tests/suporte/sem-rede.mjs): se uma trava falhar, ele para no
//   bloqueio em vez de alcançar a produção ou o emulador;
// - nenhum caso passa por todas as travas da produção.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { criarBackupSintetico } from '../../tests/suporte/backupSintetico';
import { apagarPastaTemporaria, pastaTemporaria } from '../../tests/suporte/pastaTemporaria';
import { RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';

const PRODUCAO = 'crodiloja-599eb';
const SEM_REDE = pathToFileURL(path.join(RAIZ_DO_REPOSITORIO, 'tests', 'suporte', 'sem-rede.mjs')).href;
const minutosAtras = (minutos: number) => new Date(Date.now() - minutos * 60_000).toISOString();

/** Roda o script com a rede bloqueada, na instância 0 do emulador. */
function restaurar(...argumentos: string[]) {
  const r = spawnSync(process.execPath, ['--import', SEM_REDE, 'scripts/ops/restaurar.mjs', ...argumentos], {
    cwd: RAIZ_DO_REPOSITORIO,
    encoding: 'utf8',
    env: { ...process.env, CRODILOJA_EMU_INSTANCIA: '0', CRODILOJA_EMU_PROJETO: 'demo-crodiloja' },
    timeout: 30_000,
  });
  return { status: r.status, saida: `${r.stdout}${r.stderr}` };
}

let temporaria = '';
const b: Record<string, string> = {};
beforeAll(() => {
  temporaria = pastaTemporaria();
  const criar = (nome: string, opcoes: Parameters<typeof criarBackupSintetico>[1]) => {
    b[nome] = criarBackupSintetico(path.join(temporaria, nome), opcoes);
  };
  criar('origem', {
    projeto: PRODUCAO,
    colecoes: { Produtos: [['p1', 1]] },
    subcolecoes: { 'Produtos/p1/Fotos': [['f1', 1]] },
  });
  criar('outroProjeto', { projeto: 'demo-sintetico' });
  criar('comFalhas', { projeto: PRODUCAO, falhas: ['Vendas: HTTP 500'] });
  criar('semManifesto', { projeto: PRODUCAO, comManifesto: false });
  criar('antesComFalhas', { projeto: PRODUCAO, fim: minutosAtras(1), falhas: ['Produtos: HTTP 500'] });
  criar('antesDeOutroProjeto', { projeto: 'demo-sintetico', fim: minutosAtras(1) });
  criar('antesIncremental', { projeto: PRODUCAO, fim: minutosAtras(1), tipo: 'incremental' });
  criar('antesDeUmaEmpresa', { projeto: PRODUCAO, fim: minutosAtras(1), tipo: 'completo', empresa: 'crodiloja' });
});

/** Backup da produção que terminou há `minutos`, criado na hora para a idade não variar durante os testes. */
function backupAntesCom(minutos: number) {
  return criarBackupSintetico(path.join(temporaria, `antes-${minutos}`), {
    projeto: PRODUCAO,
    fim: minutosAtras(minutos),
  });
}
afterAll(() => apagarPastaTemporaria(temporaria));

describe('a rede bloqueada nos testes', () => {
  it.each([
    ['fetch', "fetch('http://127.0.0.1:9/')"],
    ['http.request', "import('node:http').then((m) => m.request('http://127.0.0.1:9/'))"],
    ['https.request por nome', "import('node:https').then(({ request }) => request('https://127.0.0.1:9/'))"],
    ['net.connect', "import('node:net').then((m) => m.connect(9, '127.0.0.1'))"],
    ['tls.connect', "import('node:tls').then((m) => m.connect(9, '127.0.0.1'))"],
  ])('bloqueia %s', (_, codigo) => {
    const r = spawnSync(
      process.execPath,
      [
        '--import',
        SEM_REDE,
        '--input-type=module',
        '-e',
        `await ${codigo}.catch((e) => { console.error(e.message); process.exit(3); });`,
      ],
      { encoding: 'utf8', timeout: 30_000 },
    );
    expect(r.stderr).toContain('REDE BLOQUEADA NO TESTE');
    expect(r.status).toBe(3);
  });
});

describe('restaurar: parâmetros', () => {
  it.each([
    ['sem origem', [], 'Informe a origem: --backup <pasta> ou --semente <pasta>, uma das duas.'],
    ['com --backup e --semente', ['--backup', 'x', '--semente', 'y', '--tudo'], 'uma das duas.'],
    [
      'a semente na produção',
      ['--semente', 'y', '--tudo', '--destino', 'producao'],
      'A semente nunca vai para a produção.',
    ],
    [
      'sem --tudo nem --colecao',
      ['--backup', 'x'],
      'Use --tudo (restauração completa) ou --colecao <caminho>, um dos dois.',
    ],
    ['com --tudo e --colecao', ['--backup', 'x', '--tudo', '--colecao', 'Produtos'], 'um dos dois.'],
    ['--ids com --tudo', ['--backup', 'x', '--tudo', '--ids', 'a'], '--ids só vale com uma única --colecao.'],
    [
      '--ids com duas coleções',
      ['--backup', 'x', '--colecao', 'A,B', '--ids', 'a'],
      '--ids só vale com uma única --colecao.',
    ],
    [
      'destino desconhecido',
      ['--backup', 'x', '--tudo', '--destino', 'nuvem'],
      '--destino aceita "emulador", "hml" ou "producao".',
    ],
  ])('recusa %s', (_, argumentos, mensagem) => {
    const r = restaurar(...argumentos);
    expect(r.saida).toContain(mensagem);
    expect(r.status).toBe(1);
  });
});

describe('restaurar: backup de origem', () => {
  it('recusa um backup sem manifesto', () => {
    const r = restaurar('--backup', b.semManifesto!, '--tudo');
    expect(r.saida).toContain('Backup recusado: não tem manifesto.json');
    expect(r.status).toBe(1);
  });

  it('recusa um backup com leituras que falharam', () => {
    const r = restaurar('--backup', b.comFalhas!, '--tudo');
    expect(r.saida).toContain('O backup de origem teve 1 leitura(s) com falha e pode estar incompleto.');
    expect(r.status).toBe(1);
  });

  it('recusa uma coleção que não está no backup', () => {
    const r = restaurar('--backup', b.origem!, '--colecao', 'Produtos,Clientes');
    expect(r.saida).toContain('Coleções que não estão no backup: Clientes.');
    expect(r.status).toBe(1);
  });

  it('recusa ids que não estão no backup, sem mostrar e-mails inteiros', () => {
    const r = restaurar('--backup', b.origem!, '--colecao', 'Produtos', '--ids', 'p1,zz,fulano@exemplo.com');
    expect(r.saida).toContain('Ids que não estão no backup: zz, ful….');
    expect(r.saida).not.toContain('fulano@');
    expect(r.status).toBe(1);
  });

  it('com tudo certo no emulador, para no bloqueio de rede: nada chega ao emulador', () => {
    const r = restaurar('--backup', b.origem!, '--tudo');
    expect(r.saida).toContain('O emulador do Firestore não responde em 127.0.0.1:8180.');
    expect(r.status).toBe(1);
  });
});

describe('restaurar: travas da produção', () => {
  const producao = (...argumentos: string[]) =>
    restaurar('--backup', b.origem!, '--tudo', '--destino', 'producao', ...argumentos);

  it('recusa uma origem que não é backup da produção', () => {
    const r = restaurar('--backup', b.outroProjeto!, '--tudo', '--destino', 'producao');
    expect(r.saida).toContain('O backup de origem é do projeto demo-sintetico, não da produção.');
    expect(r.status).toBe(1);
  });

  it('exige --backup-antes', () => {
    const r = producao();
    expect(r.saida).toContain('Na produção, informe --backup-antes <pasta>');
    expect(r.status).toBe(1);
  });

  it.each([
    [
      'de outro projeto',
      'antesDeOutroProjeto',
      'O --backup-antes precisa ser um backup completo da produção, sem falhas.',
    ],
    ['com falhas', 'antesComFalhas', 'O --backup-antes precisa ser um backup completo da produção, sem falhas.'],
    ['sem manifesto', 'semManifesto', 'Backup recusado: não tem manifesto.json'],
    [
      'incremental',
      'antesIncremental',
      'O --backup-antes é incremental. Antes de escrever na produção, faça um completo',
    ],
    ['de uma empresa só', 'antesDeUmaEmpresa', 'O --backup-antes é de uma empresa só.'],
  ])('recusa um --backup-antes %s', (_, nome, mensagem) => {
    const r = producao('--backup-antes', b[nome]!);
    expect(r.saida).toContain(mensagem);
    expect(r.status).toBe(1);
  });

  it.each([
    ['com mais de 60 minutos', 61, 'O --backup-antes tem 61 minutos. Faça outro: o limite é 60.'],
    ['com data no futuro', -10, 'O --backup-antes tem -10 minutos. Faça outro: o limite é 60.'],
  ])('recusa um --backup-antes %s', (_, minutos, mensagem) => {
    const r = producao('--backup-antes', backupAntesCom(minutos));
    expect(r.saida).toContain(mensagem);
    expect(r.status).toBe(1);
  });
});
