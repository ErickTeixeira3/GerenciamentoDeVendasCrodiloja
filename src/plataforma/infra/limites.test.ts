// Limites do plano na v2 (F6-T10.a, F14-T03.b): sem limite, cabe sem ler; com limite, o uso sai de `Uso/atual` lido no
// servidor e a assinatura, da sessão; sem rede, `limite.semConexao`.
import { describe, expect, it } from 'vitest';

import { LIMITE_EXCEDIDO, LIMITE_SEM_CONEXAO } from '../aplicacao/limites';
import type { Alvo } from '../aplicacao/unidadeDeTrabalho';
import { erroApp } from '../dominio/erros';
import { criarLimitesV2 } from './limites';

const USO_ATUAL = 'empresa/Uso/atual';

describe('criarLimitesV2', () => {
  it('sem limite para o cadastro (plano interno), cabe sem ler nada', async () => {
    const lidos: Alvo[] = [];
    const limites = criarLimitesV2({
      leitor: {
        lerDoServidor: (alvo) => {
          lidos.push(alvo);
          return Promise.resolve(null);
        },
      },
      usoAtual: USO_ATUAL,
      assinatura: () => ({ limites: { lojas: null, produtos: null, depositos: 2 } }),
    });
    expect(await limites.conferir('produtos')).toMatchObject({ ok: true, valor: { situacao: 'sem_limite' } });
    expect(await limites.conferir('membros', 3)).toMatchObject({ ok: true, valor: { situacao: 'sem_limite' } });
    expect(lidos).toEqual([]);
  });

  it('com limite, lê Uso/atual no servidor e confere contra a assinatura da hora', async () => {
    const lidos: Alvo[] = [];
    let limite = 5;
    const limites = criarLimitesV2({
      leitor: {
        lerDoServidor: (alvo) => {
          lidos.push(alvo);
          return Promise.resolve({ produtos: 5, atualizadoEm: new Date() });
        },
      },
      usoAtual: USO_ATUAL,
      assinatura: () => ({ limites: { produtos: limite } }),
    });
    expect(await limites.conferir('produtos')).toMatchObject({
      ok: false,
      erro: { codigo: LIMITE_EXCEDIDO, detalhes: { recurso: 'produtos', limite: 5, uso: 5 } },
    });
    limite = 6; // mudou de plano: vale a assinatura nova, sem recriar a porta
    expect(await limites.conferir('produtos')).toMatchObject({ ok: true, valor: { situacao: 'dentro', restante: 0 } });
    expect(lidos).toEqual([{ colecao: USO_ATUAL }, { colecao: USO_ATUAL }]);
  });

  it('sem o documento no servidor, o uso conta como 0', async () => {
    const limites = criarLimitesV2({
      leitor: { lerDoServidor: () => Promise.resolve(null) },
      usoAtual: USO_ATUAL,
      assinatura: () => ({ limites: { depositos: 1 } }),
    });
    expect(await limites.conferir('depositos')).toMatchObject({ ok: true, valor: { usoDepois: 1 } });
    expect(await limites.conferir('depositos', 2)).toMatchObject({ ok: false, erro: { codigo: LIMITE_EXCEDIDO } });
  });

  it('sem rede, recusa com limite.semConexao; outro erro da leitura volta como veio', async () => {
    const semRede = erroApp('rede.indisponivel');
    const negado = erroApp('acesso.negado');
    let erro: unknown = semRede;
    const limites = criarLimitesV2({
      leitor: { lerDoServidor: () => Promise.reject(erro) },
      usoAtual: USO_ATUAL,
      assinatura: () => ({ limites: { fotos: 10 } }),
    });
    expect(await limites.conferir('fotos')).toMatchObject({
      ok: false,
      erro: { codigo: LIMITE_SEM_CONEXAO, causa: semRede, detalhes: { recurso: 'fotos' } },
    });
    erro = negado;
    expect(await limites.conferir('fotos')).toEqual({ ok: false, erro: negado });
    erro = new Error('outro');
    expect(await limites.conferir('fotos')).toMatchObject({ ok: false, erro: { codigo: 'erro.inesperado' } });
  });
});
