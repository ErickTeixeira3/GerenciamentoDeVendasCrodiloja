// Limites do plano nos casos de uso (F6-T10.a; D-59, DoD-28).
import { describe, expect, it } from 'vitest';

import { conferirNoPlano, LIMITE_EXCEDIDO, SEM_LIMITES } from './limites';

const PEQUENO = { limites: { produtos: 2, lojas: null, vendasMes: 1 } };

describe('conferirNoPlano', () => {
  it('cabe: devolve o resultado com o restante', () => {
    expect(conferirNoPlano(PEQUENO, { produtos: 1 }, 'produtos')).toEqual({
      ok: true,
      valor: { situacao: 'dentro', limite: 2, usoDepois: 2, restante: 0, bloqueia: false },
    });
  });

  it('limite atingido nega o cadastro, com o recurso, o limite e o uso de antes', () => {
    expect(conferirNoPlano(PEQUENO, { produtos: 2 }, 'produtos')).toEqual({
      ok: false,
      erro: { codigo: LIMITE_EXCEDIDO, detalhes: { recurso: 'produtos', limite: 2, uso: 2 } },
    });
  });

  it('a venda acima do limite passa (só avisa); sem limite e sem uso também passam', () => {
    expect(conferirNoPlano(PEQUENO, { vendasMes: 5 }, 'vendasMes')).toMatchObject({
      ok: true,
      valor: { situacao: 'excedido', bloqueia: false },
    });
    expect(conferirNoPlano(PEQUENO, { lojas: 50 }, 'lojas')).toMatchObject({
      ok: true,
      valor: { situacao: 'sem_limite' },
    });
    // campo ausente ou que não é número (como `atualizadoEm`) conta como 0
    expect(conferirNoPlano(PEQUENO, { produtos: 'x' }, 'produtos', 2)).toMatchObject({ ok: true });
  });

  it('plano menor: nada é apagado, e só o próximo cadastro é negado', () => {
    // a empresa tinha 10 produtos e passou para um plano de 2; a exclusão não consulta o limite, só desconta o uso
    expect(conferirNoPlano(PEQUENO, { produtos: 10 }, 'produtos')).toEqual({
      ok: false,
      erro: { codigo: LIMITE_EXCEDIDO, detalhes: { recurso: 'produtos', limite: 2, uso: 10 } },
    });
  });

  it('SEM_LIMITES (até a virada): tudo cabe', async () => {
    expect(await SEM_LIMITES.conferir('produtos')).toEqual({
      ok: true,
      valor: { situacao: 'sem_limite', usoDepois: 1 },
    });
  });
});
