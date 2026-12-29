// Falha de leitura com motivo, no emulador (F14-T05; AF-31, AF-51; plano §4.4): sem rede, o leitor usa o cache do
// aparelho. O que ele já leu volta do cache, e o que ele sabe que não existe volta como "não existe"; o que nunca leu
// falha com `rede.indisponivel`. Antes, essa falha virava "não existe", e uma venda pendente que já estava no banco
// podia ser recusada na conferência (`vendas.existe`).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { criarAparelho, limparEmulador, type Aparelho } from './suporte';

let a: Aparelho;

beforeAll(() => {
  a = criarAparelho();
});
afterAll(async () => {
  await a.encerrar();
});
beforeEach(() => limparEmulador());

describe('falha de leitura com motivo (F14-T05)', () => {
  it('sem rede: o lido volta do cache, o inexistente conhecido é null, e o nunca lido falha com rede.indisponivel', async () => {
    const leitor = a.sessao.dados.leitor;
    const loja = { colecao: 'empresa/Lojas', id: 'principal' };
    const inexistente = { colecao: 'loja/Vendas', id: 'venda-que-nao-existe' };
    expect(await leitor.lerDocumento(loja)).toMatchObject({ nome: expect.any(String) as unknown });
    expect(await leitor.lerDocumento(inexistente)).toBeNull();

    await a.semRede();
    try {
      expect(await leitor.lerDocumento(loja)).toMatchObject({ nome: expect.any(String) as unknown });
      expect(await leitor.lerDocumento(inexistente)).toBeNull();
      await expect(leitor.lerDocumento({ colecao: 'loja/Vendas', id: 'venda-nunca-lida' })).rejects.toMatchObject({
        codigo: 'rede.indisponivel',
      });
      // Só do cache, o que está fora dele é null, sem falhar.
      expect(await leitor.lerDoCache({ colecao: 'loja/Vendas', id: 'venda-nunca-lida' })).toBeNull();
    } finally {
      await a.comRede();
    }
  });
});
