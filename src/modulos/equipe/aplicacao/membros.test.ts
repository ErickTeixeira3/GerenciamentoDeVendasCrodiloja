import { describe, expect, it } from 'vitest';

import { ACOES_DA_PLATAFORMA, montarAcoes, resolverPermissoes, type Ator } from '@plataforma/acesso/acesso';

import {
  escopoDeGestaoDaEquipe,
  lojaTemGestor,
  montarDadosDoMembro,
  podeGerirMembro,
  validarInvariantesDaEquipe,
  type MembroDaEquipe,
} from './membros';

const ACOES = montarAcoes(ACOES_DA_PLATAFORMA).congelar();
const L1 = 'principal';
const L2 = 'filial';

const atorDe = (
  papelEmpresa: 'titular' | 'gerente' | null,
  lojas: Record<string, 'gerente' | 'vendedor'> = {},
): Ator => ({
  admin: false,
  permissoes: resolverPermissoes(papelEmpresa, lojas),
});

const membro = (
  uid: string,
  papelEmpresa: 'titular' | 'gerente' | null,
  lojas: Record<string, 'gerente' | 'vendedor'> = {},
  ativo = true,
): MembroDaEquipe => ({
  uid,
  nome: uid,
  papelEmpresa,
  lojas,
  permissoes: resolverPermissoes(papelEmpresa, lojas),
  ativo,
  versao: 1,
});

describe('equipe/aplicacao/membros (F8-T01)', () => {
  it('resolve escopo, aplica matriz e mantém invariantes de titular e gestor por loja', () => {
    expect(escopoDeGestaoDaEquipe({ admin: true, permissoes: { empresa: [], lojas: {} } }, L1, ACOES)).toBe('empresa');
    expect(escopoDeGestaoDaEquipe(atorDe('titular'), L1, ACOES)).toBe('empresa');
    expect(escopoDeGestaoDaEquipe(atorDe('gerente'), L1, ACOES)).toBe('lojas');
    expect(escopoDeGestaoDaEquipe(atorDe(null, { [L1]: 'gerente' }), L1, ACOES)).toBe('vendedores');
    expect(escopoDeGestaoDaEquipe(atorDe(null, { [L1]: 'vendedor' }), L1, ACOES)).toBe('nenhum');

    const titular = atorDe('titular');
    const gerEmp = atorDe('gerente');
    const gerL1 = atorDe(null, { [L1]: 'gerente' });
    const mTit = membro('u-tit', 'titular');
    const mVendL1 = membro('u-vl1', null, { [L1]: 'vendedor' });
    const mVendL2 = membro('u-vl2', null, { [L2]: 'vendedor' });

    expect(podeGerirMembro(titular, 'u-tit', mTit, L1, ACOES)).toBe(false);
    expect(podeGerirMembro(gerEmp, 'u-ge', mTit, L1, ACOES)).toBe(false);
    expect(podeGerirMembro(gerL1, 'u-gl1', mVendL1, L1, ACOES)).toBe(true);
    expect(podeGerirMembro(gerL1, 'u-gl1', mVendL2, L1, ACOES)).toBe(false);

    const lista = [mTit, mVendL1];
    expect(
      validarInvariantesDaEquipe(
        lista,
        [L1],
        { uid: 'u-tit', nome: 'T', papelEmpresa: 'titular', lojas: {}, ativo: false },
        'u-admin',
        true,
      ),
    ).toEqual({ valido: false, erro: 'semTitularAtivo' });
    expect(lojaTemGestor([mVendL1], L1)).toBe(false);
    expect(lojaTemGestor([membro('u-gl1', null, { [L1]: 'gerente' })], L1)).toBe(true);

    const grav = montarDadosDoMembro({
      uid: 'u1',
      nome: 'Ana',
      papelEmpresa: null,
      lojas: { [L1]: 'vendedor' },
      ativo: true,
    });
    expect(grav.permissoes.lojas[L1]).toContain('pdv.vender');
  });
});
