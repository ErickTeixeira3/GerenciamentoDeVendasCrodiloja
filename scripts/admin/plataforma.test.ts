import { describe, expect, it, vi } from 'vitest';

import {
  codigoDaAcao,
  executarAdminPlataforma,
  interpretarArgumentos,
  montarClaimsAtualizadas,
} from './plataforma.mjs';

function clienteFake(contas: readonly unknown[] = []) {
  const chamadas: { metodo: string; caminho: string; corpo: unknown }[] = [];
  return {
    projeto: 'crodiloja-599eb',
    descricao: 'PRODUÇÃO crodiloja-599eb (conta eri…)',
    chamadas,
    async chamar(metodo: string, caminho: string, corpo?: unknown) {
      chamadas.push({ metodo, caminho, corpo });
      if (caminho === '/accounts:query') return { status: 200, json: { userInfo: contas } };
      if (caminho === '/config') return { status: 200, json: {} };
      return { status: 200, json: {} };
    },
  };
}

const CONTA_ALVO = {
  localId: 'uid-alvo-123456',
  email: 'firebase@exemplo.com',
  disabled: true,
  customAttributes: JSON.stringify({ outro: 1 }),
};

describe('scripts/admin/plataforma.mjs (F8-T01 e F8-T07)', () => {
  it('interpreta argumentos e recusa ambiente desconhecido', () => {
    expect(interpretarArgumentos(['conceder', '--env', 'emulator', '--uid', 'u1', '--aplicar'])).toMatchObject({
      acao: 'conceder',
      env: 'emulator',
      uid: 'u1',
      aplicar: true,
    });
    expect(() => interpretarArgumentos(['listar', '--env', 'staging'])).toThrow(/Ambiente inválido/);
  });

  it('monta claims preservando outras propriedades', () => {
    expect(montarClaimsAtualizadas('{"outro":1}', true)).toEqual({ outro: 1, plataformaAdmin: true });
    expect(montarClaimsAtualizadas('{"outro":1,"plataformaAdmin":true}', false)).toEqual({ outro: 1 });
  });

  it('lista contas sem expor e-mails completos', async () => {
    const cliente = clienteFake([CONTA_ALVO]);
    const res = await executarAdminPlataforma(['listar', '--env', 'emulator'], { cliente });
    expect(res?.ok).toBe(true);
    expect(res?.contas?.[0]?.conta).toBe('fir…');
    expect(JSON.stringify(res)).not.toContain('firebase@exemplo.com');
  });

  it('simula por padrão e aplica conceder/revogar no emulador', async () => {
    const cliente = clienteFake([CONTA_ALVO]);
    const sim = await executarAdminPlataforma(['conceder', '--env', 'emulator', '--uid', CONTA_ALVO.localId], {
      cliente,
    });
    expect(sim?.simulado).toBe(true);
    expect(cliente.chamadas).toHaveLength(1);

    const apl = await executarAdminPlataforma(
      ['conceder', '--env', 'emulator', '--uid', CONTA_ALVO.localId, '--aplicar'],
      { cliente },
    );
    expect(apl?.simulado).toBe(false);
    expect(cliente.chamadas[2]).toMatchObject({
      caminho: '/accounts:update',
      corpo: { localId: CONTA_ALVO.localId, customAttributes: JSON.stringify({ outro: 1, plataformaAdmin: true }) },
    });
  });

  it('exige --backup-antes e --confirmar correto para excluir conta ou mudar claim em produção', async () => {
    const cliente = clienteFake([CONTA_ALVO]);
    const conferirBackup = vi.fn<() => string>(() => 'pasta-backup (manifesto abc123)');

    await expect(
      executarAdminPlataforma(
        ['excluir-conta', '--env', 'prod', '--uid', CONTA_ALVO.localId, '--confirmar', 'ERRADO'],
        { cliente, conferirBackup },
      ),
    ).rejects.toThrow(/Produção exige/);

    const simProd = await executarAdminPlataforma(
      ['excluir-conta', '--env', 'prod', '--uid', CONTA_ALVO.localId, '--backup-antes', 'bkp'],
      { cliente, conferirBackup },
    );
    expect(simProd?.simulado).toBe(true);
    expect(simProd?.codigo).toBeDefined();

    const res = await executarAdminPlataforma(
      [
        'excluir-conta',
        '--env',
        'prod',
        '--uid',
        CONTA_ALVO.localId,
        '--backup-antes',
        'bkp',
        '--confirmar',
        simProd?.codigo ?? '',
      ],
      { cliente, conferirBackup },
    );
    expect(res?.simulado).toBe(false);
    expect(cliente.chamadas.at(-1)).toEqual({
      metodo: 'POST',
      caminho: '/accounts:delete',
      corpo: { localId: CONTA_ALVO.localId },
    });
    expect(simProd?.codigo).toBe(
      codigoDaAcao({
        acao: 'excluir-conta',
        env: 'prod',
        projeto: cliente.projeto,
        uid: CONTA_ALVO.localId,
        backupAntes: 'pasta-backup (manifesto abc123)' as unknown as null,
      }),
    );
  });

  it('consulta política de senha sem erro no emulador e na nuvem', async () => {
    const emu = await executarAdminPlataforma(['politica-senha', '--env', 'emulator'], { cliente: clienteFake() });
    expect(emu?.mensagem).toContain('não cria contas');

    const prod = await executarAdminPlataforma(['politica-senha', '--env', 'prod'], { cliente: clienteFake() });
    expect(prod?.mensagem).toContain('Identity Platform');
  });
});
