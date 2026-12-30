// O `admin:empresa` (F8-T09, F8-T10; F15-T02.c, AF-55), sem rede: o plano, as travas e as recusas do comando de verdade.
// A gravação no emulador, com a trava de escrita, está em `tests/integracao/empresaPorScript.test.ts`.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { codigoConfirmacaoEmpresa, executarScriptEmpresa, interpretarArgsEmpresa } from './empresa';
import { planejarCriacaoDeEmpresa } from './lib/criacaoDeEmpresa';

/** O comando carrega o app num processo à parte: com a suíte inteira rodando, passa dos 20 s do padrão. */
const LIMITE_DO_COMANDO_MS = 60_000;
const SEM_REDE = pathToFileURL(path.join(RAIZ_DO_REPOSITORIO, 'tests', 'suporte', 'sem-rede.mjs')).href;

describe(
  'npm run admin:empresa (AF-55): o comando do package.json, com a rede bloqueada',
  { timeout: LIMITE_DO_COMANDO_MS },
  () => {
    const NOVA = ['--empresa', 'nova', '--nome', 'Nova', '--titular', 'u-tit'];
    it.each([
      ['ação desconhecida', ['apagar'], 'Ação inválida: "apagar"'],
      ['sem a empresa', ['criar-empresa'], 'Informe --empresa'],
      [
        'criar sem o nome e o titular',
        ['criar-empresa', '--empresa', 'nova'],
        'Informe --nome <nome> e --titular <uid>',
      ],
      ['produção sem backup', ['criar-empresa', '--env', 'prod', ...NOVA, '--aplicar'], 'informe --backup-antes'],
      ['emulador fora do ar', ['criar-empresa', ...NOVA], 'O emulador do Firestore não responde'],
    ])('%s: diz o motivo e sai com 1', (_, argumentos, mensagem) => {
      const comando = ['scripts/modelo/executar.mjs', 'scripts/admin/empresa.ts', ...argumentos];
      const r = spawnSync(process.execPath, ['--import', SEM_REDE, ...comando], {
        cwd: RAIZ_DO_REPOSITORIO,
        encoding: 'utf8',
        timeout: LIMITE_DO_COMANDO_MS,
      });
      expect(`${r.stdout}${r.stderr}`).toContain(mensagem);
      expect(r.status).toBe(1);
    });
  },
);

describe('scripts/admin/empresa.ts (F8-T09 e F8-T10)', () => {
  it('interpreta argumentos e recusa ambiente desconhecido', () => {
    expect(
      interpretarArgsEmpresa([
        'criar-empresa',
        '--env',
        'emulator',
        '--empresa',
        'loja-nova',
        '--nome',
        'Loja Nova',
        '--titular',
        'u-tit',
        '--aplicar',
      ]),
    ).toMatchObject({
      acao: 'criar-empresa',
      env: 'emulator',
      empresaId: 'loja-nova',
      nome: 'Loja Nova',
      titularUid: 'u-tit',
      aplicar: true,
    });
    expect(() => interpretarArgsEmpresa(['criar-empresa', '--env', 'invalido'])).toThrow(/Ambiente inválido/);
  });

  it('planeja todos os documentos v2 iniciais usando os inicializadores dos módulos (D-73)', async () => {
    const docs = await planejarCriacaoDeEmpresa(
      {
        empresaId: 'nova-emp',
        nome: 'Nova Empresa',
        titularUid: 'u-tit',
        titularNome: 'Ana',
        lojaId: 'principal',
        nomeDaLoja: 'Matriz',
      },
      undefined,
      new Date('2026-12-17T12:00:00Z'),
    );
    const caminhos = docs.map((d) => d.caminho);
    expect(caminhos).toContain('Empresas/nova-emp');
    expect(caminhos).toContain('Empresas/nova-emp/Uso/atual');
    expect(caminhos).toContain('Empresas/nova-emp/Configuracoes/alertas');
    expect(caminhos).toContain('Empresas/nova-emp/Lojas/principal');
    expect(caminhos).toContain('Empresas/nova-emp/Membros/u-tit');
    expect(caminhos).toContain('Empresas/nova-emp/Depositos/principal');
    expect(caminhos).toContain('Empresas/nova-emp/Estoques/principal');
    expect(caminhos).toContain('Empresas/nova-emp/Lojas/principal/Configuracoes/estoque');
    expect(caminhos).toContain('Empresas/nova-emp/Lojas/principal/Configuracoes/formasPagamento');
    expect(caminhos).toContain('Empresas/nova-emp/Lojas/principal/Configuracoes/formasPagamento/Versoes/1');

    const uso = docs.find((d) => d.caminho === 'Empresas/nova-emp/Uso/atual')?.dados;
    expect(uso).toMatchObject({ lojas: 1, membros: 1, depositos: 1 });
    expect(caminhos).toContain('Empresas/nova-emp/Auditoria/Empresa-nova-emp-1');
    expect(caminhos).toContain('Empresas/nova-emp/Auditoria/Deposito-principal-1');
    // F11-T07.b (AF-09): a mesma criação do app, com a auditoria de cada entidade, marcada como do script.
    expect(caminhos).toContain('Empresas/nova-emp/Auditoria/Loja-principal-1');
    expect(caminhos).toContain('Empresas/nova-emp/Auditoria/Membro-u-tit-1');
    const auditorias = docs.filter((d) => d.caminho.startsWith('Empresas/nova-emp/Auditoria/'));
    expect(auditorias).toHaveLength(7);
    for (const a of auditorias) expect(a.dados).toMatchObject({ origem: 'script', appVersao: 'script-admin' });

    // 1ª loja com id customizado também liga ao depósito inicial `principal`
    const docsCustom = await planejarCriacaoDeEmpresa(
      {
        empresaId: 'emp-custom',
        nome: 'Custom',
        titularUid: 'u-tit',
        titularNome: 'Ana',
        lojaId: 'matriz-sp',
        nomeDaLoja: 'Matriz SP',
      },
      undefined,
      new Date('2026-12-17T12:00:00Z'),
    );
    const cfgEstoque = docsCustom.find(
      (d) => d.caminho === 'Empresas/emp-custom/Lojas/matriz-sp/Configuracoes/estoque',
    );
    expect(cfgEstoque?.dados).toMatchObject({ depositoPadraoId: 'principal' });
  });

  it('cria a empresa num commit só, com cada documento exigindo que não exista (F11-T07.b, AF-09)', async () => {
    const gravacoes: { writes: readonly { currentDocument: unknown }[]; permitidos: Set<string> }[] = [];
    const destinoFake = {
      projeto: 'demo-crodiloja',
      descricao: 'emulador',
      gravar: async (writes: readonly { currentDocument: unknown }[], permitidos: Set<string>) => {
        gravacoes.push({ writes, permitidos });
        return { status: 200, json: {} };
      },
    };
    const args = ['criar-empresa', '--empresa', 'nova-emp', '--nome', 'Nova', '--titular', 'u-tit'];
    const sim = await executarScriptEmpresa(args, { destino: destinoFake as never });
    expect(sim).toMatchObject({ simulado: true, documentos: 17 });
    expect(gravacoes).toHaveLength(0);

    const r = await executarScriptEmpresa([...args, '--aplicar'], { destino: destinoFake as never });
    expect(r).toMatchObject({ simulado: false, documentos: 17 });
    expect(gravacoes).toHaveLength(1);
    expect(gravacoes[0]!.writes).toHaveLength(17);
    // A trava da escrita confere o nome completo: com o caminho curto, ela recusava tudo (AF-55).
    const nomes = (gravacoes[0]!.writes as unknown as { update: { name: string } }[]).map((w) => w.update.name);
    expect([...gravacoes[0]!.permitidos]).toEqual(nomes);
    expect(nomes[0]).toMatch(/^projects\/demo-crodiloja\/databases\/\(default\)\/documents\/Empresas\/nova-emp/);
    for (const w of gravacoes[0]!.writes) expect(w.currentDocument).toEqual({ exists: false });
  });

  it('o código de confirmação muda com qualquer dado da empresa nova', async () => {
    const destino = { projeto: 'demo-crodiloja', descricao: 'emulador' } as never;
    const codigo = async (...extras: string[]) => {
      const base = ['criar-empresa', '--empresa', 'nova-emp', '--nome', 'Nova', '--titular', 'u-tit'];
      const r = await executarScriptEmpresa([...base, ...extras], { destino });
      return r.codigo;
    };
    const codigos = await Promise.all([
      codigo(),
      codigo('--nome', 'Outra'),
      codigo('--titular', 'u-outro'),
      codigo('--titular-nome', 'Bia'),
      codigo('--loja-id', 'matriz'),
      codigo('--loja', 'Matriz'),
    ]);
    expect(new Set(codigos).size).toBe(codigos.length);
    expect(await codigo()).toBe(codigos[0]);
  });

  it('cria mais de uma loja, cada uma com as configurações dela e contada no uso (F15-T02.c)', async () => {
    const docs = await planejarCriacaoDeEmpresa({
      empresaId: 'duas',
      nome: 'Duas',
      titularUid: 'u-tit',
      titularNome: 'Ana',
      lojaId: 'loja-1',
      nomeDaLoja: 'Loja 1',
      outrasLojas: [{ lojaId: 'loja-2', nome: 'Loja 2' }],
    });
    const de = (caminho: string) => docs.find((d) => d.caminho === `Empresas/duas${caminho}`)?.dados;
    expect(de('')).toMatchObject({ situacaoLojas: { 'loja-1': 'ativa', 'loja-2': 'ativa' } });
    expect(de('/Uso/atual')).toMatchObject({ lojas: 2, membros: 1 });
    expect(de('/Lojas/loja-2/Configuracoes/formasPagamento')).toBeDefined();
    expect(de('/Auditoria/Loja-loja-2-1')).toMatchObject({ origem: 'script' });
  });

  it('recusa empresaId inválido antes de planejar', async () => {
    await expect(
      planejarCriacaoDeEmpresa({
        empresaId: 'a/b',
        nome: 'X',
        titularUid: 'u',
        titularNome: 'U',
        lojaId: 'principal',
        nomeDaLoja: 'P',
      }),
    ).rejects.toThrow(/inválido/);
  });

  it('gera código de confirmação determinístico para produção e encerra empresa com versão e auditoria', async () => {
    const c1 = codigoConfirmacaoEmpresa({ acao: 'encerrar-empresa', empresaId: 'emp-1', env: 'prod' });
    const c2 = codigoConfirmacaoEmpresa({ acao: 'encerrar-empresa', empresaId: 'emp-1', env: 'prod' });
    expect(c1).toMatch(/^[0-9A-F]{8}$/);
    expect(c1).toBe(c2);

    const gravacoes: { writes: readonly unknown[]; permitidos: Set<string> }[] = [];
    const destinoFake = {
      projeto: 'crodiloja-599eb',
      descricao: 'PRODUÇÃO crodiloja-599eb',
      raiz: 'https://firestore.googleapis.com/v1/projects/crodiloja-599eb/databases/(default)',
      ler: async () => ({
        status: 200,
        json: {
          updateTime: '2026-12-17T10:00:00Z',
          fields: {
            nome: { stringValue: 'Cliente X' },
            situacao: { stringValue: 'ativa' },
            versao: { integerValue: '3' },
          },
        },
      }),
      gravar: async (writes: readonly unknown[], permitidos: Set<string>) => {
        gravacoes.push({ writes, permitidos });
        return { status: 200, json: {} };
      },
    };
    const conferirBackup = vi.fn<() => string>(() => 'bkp-dir (manifesto 1234567890ab)');

    const sim = await executarScriptEmpresa(
      ['encerrar-empresa', '--env', 'prod', '--empresa', 'emp-x', '--backup-antes', 'bkp-dir'],
      { destino: destinoFake as never, conferirBackup },
    );
    expect(sim.simulado).toBe(true);
    expect(sim.codigo).toMatch(/^[0-9A-F]{8}$/);

    const aplicado = await executarScriptEmpresa(
      [
        'encerrar-empresa',
        '--env',
        'prod',
        '--empresa',
        'emp-x',
        '--backup-antes',
        'bkp-dir',
        '--confirmar',
        sim.codigo ?? '',
      ],
      { destino: destinoFake as never, conferirBackup, agora: new Date('2026-12-17T15:00:00Z') },
    );
    expect(aplicado.simulado).toBe(false);
    expect(gravacoes).toHaveLength(1);
    const DOCUMENTOS = 'projects/crodiloja-599eb/databases/(default)/documents';
    expect([...gravacoes[0]!.permitidos]).toEqual([
      `${DOCUMENTOS}/Empresas/emp-x`,
      `${DOCUMENTOS}/Empresas/emp-x/Auditoria/Empresa-emp-x-4`,
    ]);
    const [wEmp, wAud] = gravacoes[0]!.writes as { update: { fields: Record<string, unknown> } }[];
    expect(wEmp?.update.fields['versao']).toEqual({ integerValue: '4' });
    expect(wEmp?.update.fields['situacao']).toEqual({ stringValue: 'encerrada' });
    expect(wAud?.update.fields['evento']).toEqual({ stringValue: 'SituacaoDaEmpresaAlterada' });
  });
});
