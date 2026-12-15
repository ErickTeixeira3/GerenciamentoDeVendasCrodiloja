// Limites do plano na v2 (F6-T10.a): o uso sai de `Uso/atual` no cache e a assinatura, da sessão.
import { describe, expect, it } from 'vitest';

import { LIMITE_EXCEDIDO } from '../aplicacao/limites';
import type { Alvo } from '../aplicacao/unidadeDeTrabalho';
import { criarLimitesV2 } from './limites';

describe('criarLimitesV2', () => {
  it('lê Uso/atual do cache e confere contra a assinatura da hora', async () => {
    const lidos: Alvo[] = [];
    let limite = 5;
    const limites = criarLimitesV2({
      leitor: {
        lerDoCache: (alvo) => {
          lidos.push(alvo);
          return Promise.resolve({ produtos: 5, atualizadoEm: new Date() });
        },
      },
      usoAtual: 'empresa/Uso/atual',
      assinatura: () => ({ limites: { produtos: limite } }),
    });
    expect(await limites.conferir('produtos')).toMatchObject({ ok: false, erro: { codigo: LIMITE_EXCEDIDO } });
    limite = 6; // mudou de plano: vale a assinatura nova, sem recriar a porta
    expect(await limites.conferir('produtos')).toMatchObject({ ok: true, valor: { situacao: 'dentro', restante: 0 } });
    expect(lidos).toEqual([{ colecao: 'empresa/Uso/atual' }, { colecao: 'empresa/Uso/atual' }]);
  });

  it('sem o documento no cache, o uso conta como 0 (a regra confere no servidor)', async () => {
    const limites = criarLimitesV2({
      leitor: { lerDoCache: () => Promise.resolve(null) },
      usoAtual: 'empresa/Uso/atual',
      assinatura: () => ({ limites: { depositos: 1 } }),
    });
    expect(await limites.conferir('depositos')).toMatchObject({ ok: true, valor: { usoDepois: 1 } });
    expect(await limites.conferir('depositos', 2)).toMatchObject({ ok: false });
  });
});
