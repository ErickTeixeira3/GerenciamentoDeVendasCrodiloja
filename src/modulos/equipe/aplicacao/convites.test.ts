import { describe, expect, it } from 'vitest';

import { ACOES_DA_PLATAFORMA, montarAcoes, resolverPermissoes } from '@plataforma/acesso/acesso';

import {
  caminhoDoConvite,
  conviteEstaPendente,
  montarNovoConvite,
  podeAceitarConvite,
  podeGerirConvite,
  situacaoEfetivaDoConvite,
} from './convites';

const AGORA = new Date('2026-12-17T12:00:00Z');
const FUTURO = new Date('2026-12-24T12:00:00Z');
const PASSADO = new Date('2026-12-10T12:00:00Z');

describe('equipe/aplicacao/convites (F8-T11)', () => {
  it('monta e valida convites', () => {
    expect(montarNovoConvite({ email: 'invalido', papelEmpresa: 'gerente', lojas: {} }, AGORA)).toEqual({
      ok: false,
      erro: 'emailInvalido',
    });
    const r = montarNovoConvite(
      { email: ' Novo@Teste.Local ', papelEmpresa: null, lojas: { principal: 'vendedor' } },
      AGORA,
    );
    expect(r.ok).toBe(true);
    const dados = r.ok ? r.dados : null;
    expect(dados?.email).toBe('novo@teste.local');
    expect(dados?.expiraEm.toISOString()).toBe(FUTURO.toISOString());

    const base = { email: 'novo@teste.local', situacao: 'pendente', expiraEm: FUTURO };
    expect(conviteEstaPendente(base, AGORA)).toBe(true);
    expect(podeAceitarConvite(base, 'NOVO@teste.local', AGORA)).toEqual({ ok: true });
    expect(podeAceitarConvite(base, 'outro@teste.local', AGORA)).toEqual({ ok: false, motivo: 'emailDiferente' });
    expect(podeAceitarConvite({ ...base, expiraEm: PASSADO }, 'novo@teste.local', AGORA)).toEqual({
      ok: false,
      motivo: 'expirado',
    });
    expect(caminhoDoConvite('crodiloja', 'conv-1')).toBe('/convite/crodiloja/conv-1');
    expect(situacaoEfetivaDoConvite(base, AGORA)).toBe('pendente');
    expect(situacaoEfetivaDoConvite({ ...base, expiraEm: PASSADO }, AGORA)).toBe('expirado');
    expect(situacaoEfetivaDoConvite({ ...base, situacao: 'cancelado' }, AGORA)).toBe('cancelado');

    const titular = { admin: false, permissoes: resolverPermissoes('titular', {}) };
    const gerEmp = { admin: false, permissoes: resolverPermissoes('gerente', {}) };
    const gerLoja = { admin: false, permissoes: resolverPermissoes(null, { l1: 'gerente' }) };
    const vend = { admin: false, permissoes: resolverPermissoes(null, { l1: 'vendedor' }) };
    const convEmpresa = { papelEmpresa: 'gerente' as const, lojas: {} };
    const convVendL1 = { papelEmpresa: null, lojas: { l1: 'vendedor' as const } };
    const convVendL2 = { papelEmpresa: null, lojas: { l2: 'vendedor' as const } };

    const ACOES = montarAcoes(ACOES_DA_PLATAFORMA).congelar();
    expect(podeGerirConvite(titular, 'l1', convEmpresa, ACOES)).toBe(true);
    expect(podeGerirConvite(gerEmp, 'l1', convEmpresa, ACOES)).toBe(false);
    expect(podeGerirConvite(gerEmp, 'l1', convVendL2, ACOES)).toBe(true);
    expect(podeGerirConvite(gerLoja, 'l1', convVendL1, ACOES)).toBe(true);
    expect(podeGerirConvite(gerLoja, 'l1', convVendL2, ACOES)).toBe(false);
    expect(podeGerirConvite(gerLoja, 'l1', convEmpresa, ACOES)).toBe(false);
    expect(podeGerirConvite(vend, 'l1', convVendL1, ACOES)).toBe(false);
  });
});
