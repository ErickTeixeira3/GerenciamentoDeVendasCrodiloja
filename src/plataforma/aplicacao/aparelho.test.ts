import { describe, expect, it, vi } from 'vitest';

import { CHAVE_DA_ULTIMA_CONTA, prepararContaNoAparelho, type CacheDoAparelho } from './aparelho';
import { erroApp, falha, sucesso } from '../dominio/erros';
import { criarArmazenamentoEmMemoria } from '../infra/adaptadores';

function cacheFalso(resultado = sucesso(undefined) as Awaited<ReturnType<CacheDoAparelho['limpar']>>) {
  return {
    esperarEnvios: vi.fn<CacheDoAparelho['esperarEnvios']>(() => Promise.resolve(true)),
    limpar: vi.fn<CacheDoAparelho['limpar']>(() => Promise.resolve(resultado)),
  };
}

describe('conta no aparelho (F4-T06.b; plano §4.6, passo 5)', () => {
  it('1º acesso e a mesma conta de novo: não limpa nada e lembra a conta', async () => {
    const base = criarArmazenamentoEmMemoria();
    const cache = cacheFalso();
    expect(await prepararContaNoAparelho(base, cache, 'u1')).toEqual(sucesso(false));
    expect(await prepararContaNoAparelho(base, cache, 'u1')).toEqual(sucesso(false));
    expect(cache.limpar).not.toHaveBeenCalled();
    expect(base.ler(CHAVE_DA_ULTIMA_CONTA)).toBe('u1');
  });

  it('outra conta: limpa o cache e apaga só as chaves da conta anterior', async () => {
    const base = criarArmazenamentoEmMemoria();
    const cache = cacheFalso();
    await prepararContaNoAparelho(base, cache, 'u1');
    base.gravar('pdv:u1:e:l:carrinho', '{}');
    base.gravar('gate:u1:ultimaLoja', '{}');
    base.gravar('pdv:u2:e:l:carrinho', '{}');
    base.gravar('crodiloja_theme', 'dark');
    expect(await prepararContaNoAparelho(base, cache, 'u2')).toEqual(sucesso(true));
    expect(cache.limpar).toHaveBeenCalledOnce();
    expect([...base.chaves()].sort()).toEqual(['crodiloja_theme', CHAVE_DA_ULTIMA_CONTA, 'pdv:u2:e:l:carrinho']);
    expect(base.ler(CHAVE_DA_ULTIMA_CONTA)).toBe('u2');
  });

  it('se a limpeza falha, nada é apagado e a conta anterior continua a última', async () => {
    const base = criarArmazenamentoEmMemoria();
    await prepararContaNoAparelho(base, cacheFalso(), 'u1');
    base.gravar('pdv:u1:e:l:carrinho', '{}');
    const erro = falha(erroApp('aparelho.cacheEmUso'));
    expect(await prepararContaNoAparelho(base, cacheFalso(erro), 'u2')).toEqual(erro);
    expect(base.ler('pdv:u1:e:l:carrinho')).toBe('{}');
    expect(base.ler(CHAVE_DA_ULTIMA_CONTA)).toBe('u1');
  });
});
