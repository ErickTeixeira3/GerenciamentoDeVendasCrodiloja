// O `seed:gerar` de verdade (F0-T06, F15-T02.c), pelo mesmo executor do `package.json`, com a rede bloqueada e um backup
// sintético (R-0017): a semente sai anonimizada, com a empresa fictícia de duas lojas criada pelo criador do app.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { criarBackupSintetico } from '../../tests/suporte/backupSintetico';
import { apagarPastaTemporaria, pastaTemporaria } from '../../tests/suporte/pastaTemporaria';
import { auditarEsquemas } from '../audit/lib/esquemas';
import { auditarInvariantes } from '../audit/lib/invariantes';
import { decodificarCampos } from '../migrations/lib/valores';
import { colecaoDe } from '../ops/lib/documentos.mjs';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { abrirSemente } from './lib/arquivos.mjs';
import { comEmpresaFicticia, type Semente } from './lib/empresaFicticia';

const SEM_REDE = pathToFileURL(path.join(RAIZ_DO_REPOSITORIO, 'tests', 'suporte', 'sem-rede.mjs')).href;
const FICTICIA = 'Empresas/empresa-ficticia';
const LIMITE_DO_COMANDO_MS = 60_000;
const TITULAR = 'Usuarios/titular-da-empresa-ficticia';

let temporaria = '';
let backup = '';
beforeAll(() => {
  temporaria = pastaTemporaria();
  backup = criarBackupSintetico(path.join(temporaria, 'backup'), {
    projeto: 'crodiloja-599eb',
    colecoes: { Empresas: [['crodiloja', 1]] },
    subcolecoes: { 'Empresas/crodiloja/Produtos': [['p1', 1]] },
    contas: [{ localId: 'u1', uid: 'u1', email: 'ana@exemplo.com', createdAt: '2026-10-09T00:00:00.000Z' }],
  });
});
afterAll(() => apagarPastaTemporaria(temporaria));

function gerar(...argumentos: string[]) {
  const comando = ['scripts/modelo/executar.mjs', 'scripts/seed/gerar.ts', ...argumentos];
  const r = spawnSync(process.execPath, ['--import', SEM_REDE, ...comando], {
    cwd: RAIZ_DO_REPOSITORIO,
    encoding: 'utf8',
    env: { ...process.env, CRODILOJA_DADOS: path.join(temporaria, 'dados') },
    timeout: LIMITE_DO_COMANDO_MS,
  });
  return { status: r.status, saida: `${r.stdout}${r.stderr}` };
}

// Cada comando é um processo que carrega o app: com a suíte inteira rodando, passa dos 20 s do padrão.
describe('seed:gerar', { timeout: LIMITE_DO_COMANDO_MS }, () => {
  it('grava os dados do backup anonimizados e a empresa fictícia, com duas lojas e o titular dela', () => {
    const r = gerar('--backup', backup, '--tipo', 'ensaio', '--nome', 'x');
    expect(r).toMatchObject({ status: 0 });
    expect(r.saida).not.toContain('ana@exemplo.com');

    const semente: Semente & { manifesto: unknown } = abrirSemente(path.join(temporaria, 'dados', 'seed', 'x'));
    expect(semente.contas).toEqual([
      { uid: 'u1', email: 'usuario1@teste.local', desabilitada: false },
      { uid: 'titular-da-empresa-ficticia', email: 'titular.ficticio@teste.local', desabilitada: false },
    ]);
    const caminhos = semente.documentos.map((d) => d.caminho);
    expect(caminhos).toEqual(
      expect.arrayContaining([
        'Empresas/crodiloja',
        'Empresas/crodiloja/Produtos/p1',
        FICTICIA,
        `${FICTICIA}/Lojas/loja-1`,
        `${FICTICIA}/Lojas/loja-2`,
        `${FICTICIA}/Lojas/loja-2/Configuracoes/formasPagamento/Versoes/1`,
        `${FICTICIA}/Membros/titular-da-empresa-ficticia`,
        TITULAR,
      ]),
    );
    // As contagens do manifesto, que o `emu:seed` confere depois da carga, são as dos documentos.
    const contagens: Record<string, number> = {};
    for (const c of caminhos.map(colecaoDe) as string[]) contagens[c] = (contagens[c] ?? 0) + 1;
    expect(semente.manifesto).toMatchObject({ contagens });
    expect(Object.keys((semente.manifesto as Semente).contagens).sort()).toEqual(Object.keys(contagens).sort());

    // A empresa passa nas auditorias do `audit:schema` e do `audit:invariantes`.
    const instantaneo = new Map(
      semente.documentos
        .filter((d) => d.caminho.startsWith(FICTICIA) || d.caminho === TITULAR)
        .map((d) => [d.caminho, decodificarCampos(d.fields as Parameters<typeof decodificarCampos>[0])] as const),
    );
    const esquemas = auditarEsquemas(instantaneo, 'empresa-ficticia');
    expect(esquemas.erros).toEqual([]);
    expect(esquemas.conferidos).toBe(instantaneo.size);
    expect(auditarInvariantes(instantaneo, 'empresa-ficticia')).toMatchObject({
      erros: [],
      avisos: [`${FICTICIA}/Lojas/loja-2/Configuracoes/estoque: a loja ainda não tem depósito.`],
    });
    expect(instantaneo.get(FICTICIA)).toMatchObject({ situacaoLojas: { 'loja-1': 'ativa', 'loja-2': 'ativa' } });
    expect(instantaneo.get(`${FICTICIA}/Uso/atual`)).toMatchObject({ lojas: 2, membros: 1, depositos: 1 });
  });

  it('não sobrescreve uma semente', () => {
    expect(gerar('--backup', backup, '--tipo', 'ensaio', '--nome', 'x')).toMatchObject({
      status: 1,
      saida: expect.stringContaining('não será sobrescrita') as string,
    });
  });

  it('sem o backup, diz o que faltou', () => {
    expect(gerar('--tipo', 'teste')).toMatchObject({
      status: 1,
      saida: expect.stringContaining('Informe --backup') as string,
    });
  });

  it('recusa um backup que já tem a empresa fictícia', async () => {
    const semente = { contas: [], documentos: [{ caminho: `${FICTICIA}/Lojas/loja-1`, fields: {} }], contagens: {} };
    await expect(comEmpresaFicticia(semente, new Date())).rejects.toThrow('O backup já tem a empresa');
  });
});
