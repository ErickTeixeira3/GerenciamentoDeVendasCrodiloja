import { describe, expect, it } from 'vitest';

import { lojasAcessiveis, type Participacao } from './participacoes';
import { resolverPermissoes } from '../acesso/acesso';

const membro = (empresaId: string, papelEmpresa: 'titular' | 'gerente' | null, lojas: Participacao['lojas'] = {}) => ({
  empresaId,
  papelEmpresa,
  lojas,
  permissoes: resolverPermissoes(papelEmpresa, lojas),
});

describe('lojas acessíveis (F4-T06.a; plano §4.6)', () => {
  const lojasPorEmpresa = { a: ['a1', 'a2'], b: ['b1'] };

  it('o admin entra em todas as lojas que vê, sem ser membro', () => {
    expect(lojasAcessiveis({ admin: true, participacoes: [], lojasPorEmpresa })).toEqual([
      { empresaId: 'a', lojaId: 'a1' },
      { empresaId: 'a', lojaId: 'a2' },
      { empresaId: 'b', lojaId: 'b1' },
    ]);
    expect(lojasAcessiveis({ admin: true, participacoes: [] })).toEqual([]);
  });

  it('o membro: todas as lojas da empresa com papel nela; só as dos papéis de loja sem; sem repetir', () => {
    const daConta = {
      admin: false,
      participacoes: [membro('a', 'gerente', { a2: 'vendedor' }), membro('b', null, { b9: 'vendedor' })],
      lojasPorEmpresa,
    };
    expect(lojasAcessiveis(daConta)).toEqual([
      { empresaId: 'a', lojaId: 'a1' },
      { empresaId: 'a', lojaId: 'a2' },
      { empresaId: 'b', lojaId: 'b9' },
    ]);
    expect(lojasAcessiveis({ admin: false, participacoes: [membro('c', 'titular')] })).toEqual([]);
  });
});
