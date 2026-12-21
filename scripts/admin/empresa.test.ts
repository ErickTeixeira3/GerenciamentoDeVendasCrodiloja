import { describe, expect, it, vi } from 'vitest';

import {
  codigoConfirmacaoEmpresa,
  executarScriptEmpresa,
  interpretarArgsEmpresa,
  planejarCriacaoDeEmpresa,
} from './empresa';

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
    expect(gravacoes[0]!.permitidos.size).toBe(17);
    for (const w of gravacoes[0]!.writes) expect(w.currentDocument).toEqual({ exists: false });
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
    expect([...gravacoes[0]!.permitidos]).toEqual(['Empresas/emp-x', 'Empresas/emp-x/Auditoria/Empresa-emp-x-4']);
    const [wEmp, wAud] = gravacoes[0]!.writes as { update: { fields: Record<string, unknown> } }[];
    expect(wEmp?.update.fields['versao']).toEqual({ integerValue: '4' });
    expect(wEmp?.update.fields['situacao']).toEqual({ stringValue: 'encerrada' });
    expect(wAud?.update.fields['evento']).toEqual({ stringValue: 'SituacaoDaEmpresaAlterada' });
  });
});
