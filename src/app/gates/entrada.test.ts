import { describe, expect, it } from 'vitest';

import { lerRota } from '../rotas';
import { decidirEntrada, lembrarLoja, lerLojaLembrada } from './entrada';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';

const L1 = { empresaId: 'e1', lojaId: 'l1' };
const L2 = { empresaId: 'e1', lojaId: 'l2' };

describe('em que loja entrar (F4-T06.a; plano §4.6)', () => {
  it('sem loja, sem acesso; com uma só, ela, venha de onde vier', () => {
    expect(decidirEntrada([], lerRota('/'), null)).toEqual({ tipo: 'semAcesso' });
    for (const caminho of ['/', '/login', '/escolher', '/e/e1/l/l9/pdv']) {
      expect(decidirEntrada([L1], lerRota(caminho), null)).toEqual({ tipo: 'entrar', loja: L1 });
    }
  });

  it('a loja da URL, se a conta entra nela; com várias, a escolha ou a lembrada', () => {
    expect(decidirEntrada([L1, L2], lerRota('/e/e1/l/l2/vendas'), L1)).toEqual({ tipo: 'entrar', loja: L2 });
    expect(decidirEntrada([L1, L2], lerRota('/escolher'), L1)).toEqual({ tipo: 'escolher' });
    expect(decidirEntrada([L1, L2], lerRota('/'), L2)).toEqual({ tipo: 'entrar', loja: L2 });
    expect(decidirEntrada([L1, L2], lerRota('/e/e9/l/l1/pdv'), null)).toEqual({ tipo: 'escolher' });
    expect(decidirEntrada([L1, L2], lerRota('/'), { empresaId: 'e1', lojaId: 'fechada' })).toEqual({
      tipo: 'escolher',
    });
  });

  it('a última loja fica no aparelho por conta; lixo no lugar vale como nenhuma', () => {
    const base = criarArmazenamentoEmMemoria();
    expect(lerLojaLembrada(base, 'u1')).toBeNull();
    lembrarLoja(base, 'u1', L2);
    expect(lerLojaLembrada(base, 'u1')).toEqual(L2);
    expect(lerLojaLembrada(base, 'u2')).toBeNull();
    base.gravar('gate:u3:ultimaLoja', '{quebrado');
    expect(lerLojaLembrada(base, 'u3')).toBeNull();
    base.gravar('gate:u4:ultimaLoja', '{"empresaId":1}');
    expect(lerLojaLembrada(base, 'u4')).toBeNull();
  });
});
