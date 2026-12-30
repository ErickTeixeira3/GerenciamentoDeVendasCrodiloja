// O `admin:empresa` no emulador (F15-T02.c, AF-55): o comando do `package.json`, com o destino e a trava de escrita de
// verdade. O que ele grava passa nas auditorias, antes e depois do encerramento. Dados sintéticos.
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';

import { principal as adminEmpresa } from '../../scripts/admin/empresa';
import { principal as auditar } from '../../scripts/audit/auditar';
import { emuladorDaInstancia } from '../../scripts/seed/lib/carga.mjs';
import { criarAparelho, limparEmulador, type Aparelho } from './suporte';

const NOVA = ['--empresa', 'nova', '--nome', 'Empresa Nova', '--titular', 'u-nova', '--loja', 'Matriz'];

let a: Aparelho;
let doTitular: Aparelho;
const linhas: string[] = [];
beforeAll(() => {
  a = criarAparelho(undefined, { admin: true });
  doTitular = criarAparelho(undefined, { conta: { uid: 'u-nova', email: 'nova@teste.local' } });
  vi.spyOn(console, 'log').mockImplementation((texto: unknown) => void linhas.push(String(texto)));
});
afterAll(async () => {
  vi.restoreAllMocks();
  await Promise.all([a.encerrar(), doTitular.encerrar()]);
});
beforeEach(() => limparEmulador());

const auditorias = async () => {
  for (const comando of ['schema', 'invariantes']) {
    linhas.length = 0;
    expect({ comando, codigo: await auditar([comando, '--empresa', 'nova']), linhas }).toMatchObject({ codigo: 0 });
  }
};
const SEM_CONTA = 'Empresas/nova/Membros/u-nova: o membro não tem conta (Usuarios/u-nova).';

it('simula, cria e encerra a empresa; criar de novo é recusado sem mudar nada', async () => {
  linhas.length = 0;
  expect(await adminEmpresa(['criar-empresa', ...NOVA])).toBe(0);
  expect(linhas.join('\n')).toMatch(/SIMULAÇÃO.*17 docs[\s\S]*Código de confirmação: [0-9A-F]{8}/);
  expect(await a.ler('Empresas/nova')).toBeNull();

  expect(await adminEmpresa(['criar-empresa', ...NOVA, '--aplicar'])).toBe(0);
  expect(await a.ler('Empresas/nova')).toMatchObject({ situacao: 'ativa', titularUid: 'u-nova', versao: 1 });
  expect(await emuladorDaInstancia(process.env).contar('Empresas/nova/Auditoria')).toBe(7);

  // Até o titular entrar pela primeira vez, a auditoria acusa o membro sem conta: é o que mostra um UID digitado errado.
  linhas.length = 0;
  expect(await auditar(['invariantes', '--empresa', 'nova'])).toBe(1);
  expect(linhas.join('\n')).toContain(SEM_CONTA);
  const entrada = await doTitular.app.usuario.salvarUltimoContexto('u-nova', {
    empresaId: 'nova',
    lojaId: 'principal',
  });
  expect(entrada).toMatchObject({ ok: true });
  await auditorias();

  await expect(adminEmpresa(['criar-empresa', ...NOVA, '--aplicar'])).rejects.toThrow('HTTP 409');

  expect(await adminEmpresa(['encerrar-empresa', '--empresa', 'nova', '--aplicar'])).toBe(0);
  expect(await a.ler('Empresas/nova')).toMatchObject({ situacao: 'encerrada', titularUid: 'u-nova', versao: 2 });
  await auditorias();
});
