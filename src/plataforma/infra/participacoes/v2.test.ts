// Participações v2 (F6-T02.b): dos `Membros` pelo grupo, com as lojas de `situacaoLojas`, sobre o banco em memória.
import { describe, expect, it } from 'vitest';

import { lojasAcessiveis } from '../../aplicacao/participacoes';
import { resolverPermissoes } from '../../acesso/acesso';
import { criarRegistroDeColecoes, declararColecao } from '../../registros/colecoes';
import { criarCaminhosGlobais } from '../../tenancy/caminhos';
import { criarRelogioManual } from '../adaptadores';
import { criarBancoEmMemoria } from '../unidadeDeTrabalho/memoria';
import { criarLeituraDasParticipacoesEmMemoria } from './memoria';
import { criarParticipacoesV2, type LeituraDasParticipacoesV2 } from './v2';

const CHAVES = { membros: 'empresa/Membros', empresas: 'global/Empresas' };
const caminhos = criarCaminhosGlobais(
  criarRegistroDeColecoes([
    declararColecao('global', 'Empresas', { dono: 'plataforma' }),
    declararColecao('empresa', 'Membros', { dono: 'plataforma' }),
  ]),
);

function preparar() {
  const banco = criarBancoEmMemoria(criarRelogioManual(new Date('2026-12-15T12:00:00Z')));
  const membro = (
    papelEmpresa: 'titular' | 'gerente' | null,
    lojas: Record<string, 'gerente' | 'vendedor'>,
    ativo = true,
  ) => ({
    uid: 'u1',
    nome: 'Ana',
    papelEmpresa,
    lojas,
    permissoes: resolverPermissoes(papelEmpresa, lojas),
    ativo,
  });
  banco.semear('Empresas/emp1', { situacaoLojas: { principal: 'ativa', filial: 'encerrada' } });
  banco.semear('Empresas/emp2', { situacaoLojas: { l9: 'ativa', l10: 'ativa' } });
  banco.semear('Empresas/emp3', { situacaoLojas: { x: 'ativa' } });
  banco.semear('Empresas/emp2/Membros/u1', membro(null, { l9: 'vendedor' }));
  banco.semear('Empresas/emp1/Membros/u1', membro('titular', {}));
  banco.semear('Empresas/emp3/Membros/u1', membro('gerente', {}, false)); // desativado
  banco.semear('Empresas/emp1/Membros/u2', { ...membro('gerente', {}), uid: 'u2' });
  return criarLeituraDasParticipacoesEmMemoria(banco, caminhos, CHAVES);
}

describe('participações v2', () => {
  it('membro: só os ativos, na ordem das empresas; lojas da empresa toda só onde tem papel na empresa', async () => {
    const fonte = criarParticipacoesV2(preparar(), () => Promise.resolve(false));
    const r = await fonte.daConta('u1');
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(r.valor.admin).toBe(false);
    expect(r.valor.participacoes.map((p) => [p.empresaId, p.papelEmpresa, p.lojas])).toEqual([
      ['emp1', 'titular', {}],
      ['emp2', null, { l9: 'vendedor' }],
    ]);
    expect(r.valor.participacoes[0]?.permissoes).toEqual(resolverPermissoes('titular', {}));
    expect(r.valor.lojasPorEmpresa).toEqual({ emp1: ['filial', 'principal'] });
    expect(lojasAcessiveis(r.valor)).toEqual([
      { empresaId: 'emp1', lojaId: 'filial' },
      { empresaId: 'emp1', lojaId: 'principal' },
      { empresaId: 'emp2', lojaId: 'l9' },
    ]);
  });

  it('admin (claim): vê as lojas de todas as empresas, mesmo sem ser membro', async () => {
    const fonte = criarParticipacoesV2(preparar(), (uid) => Promise.resolve(uid === 'adm'));
    const r = await fonte.daConta('adm');
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(r.valor).toEqual({
      admin: true,
      participacoes: [],
      lojasPorEmpresa: { emp1: ['filial', 'principal'], emp2: ['l10', 'l9'], emp3: ['x'] },
    });
  });

  it('conta sem empresa: nada; erro da leitura volta como resultado', async () => {
    const vazia = await criarParticipacoesV2(preparar(), () => Promise.resolve(false)).daConta('ninguem');
    expect(vazia).toEqual({ ok: true, valor: { admin: false, participacoes: [] } });
    const falhando: LeituraDasParticipacoesV2 = {
      membrosDaConta: () => Promise.reject(new Error('caiu')),
      empresa: () => Promise.resolve(null),
      empresas: () => Promise.resolve([]),
    };
    const semRede: LeituraDasParticipacoesV2 = {
      ...falhando,
      membrosDaConta: () => Promise.reject({ codigo: 'rede.indisponivel' }),
    };
    expect(await criarParticipacoesV2(falhando, () => Promise.resolve(false)).daConta('u1')).toMatchObject({
      ok: false,
      erro: { codigo: 'erro.inesperado' },
    });
    expect(await criarParticipacoesV2(semRede, () => Promise.resolve(false)).daConta('u1')).toEqual({
      ok: false,
      erro: { codigo: 'rede.indisponivel' },
    });
    // F15-T05.c: o admin não precisa ser membro; sem rede e sem os membros no aparelho, entra pelas empresas guardadas.
    const doAdmin: LeituraDasParticipacoesV2 = {
      ...semRede,
      empresas: () => Promise.resolve([{ id: 'e', dados: { situacaoLojas: { principal: 'ativa' } } }]),
    };
    expect(await criarParticipacoesV2(doAdmin, () => Promise.resolve(true)).daConta('adm')).toEqual({
      ok: true,
      valor: { admin: true, participacoes: [], lojasPorEmpresa: { e: ['principal'] } },
    });
    expect(await criarParticipacoesV2(falhando, () => Promise.resolve(true)).daConta('adm')).toMatchObject({
      ok: false,
      erro: { codigo: 'erro.inesperado' },
    });
  });

  it('membro sem os mapas e empresa que sumiu: papéis vazios, sem lojas da empresa', async () => {
    const leitura: LeituraDasParticipacoesV2 = {
      membrosDaConta: () =>
        Promise.resolve([{ empresaId: 'e', dados: { uid: 'u1', ativo: true, papelEmpresa: 'gerente' } }]),
      empresa: () => Promise.resolve(null),
      empresas: () => Promise.resolve([]),
    };
    const r = await criarParticipacoesV2(leitura, () => Promise.resolve(false)).daConta('u1');
    expect(r).toEqual({
      ok: true,
      valor: {
        admin: false,
        participacoes: [{ empresaId: 'e', papelEmpresa: 'gerente', lojas: {}, permissoes: { empresa: [], lojas: {} } }],
      },
    });
  });
});
