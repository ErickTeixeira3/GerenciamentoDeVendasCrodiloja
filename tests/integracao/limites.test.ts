// Limites do plano no emulador (F14-T03.b; AF-28; plano §4.6, passos 1 e 5): com limite para o cadastro, o caso de uso
// lê o `Uso/atual` no servidor antes de gravar. Cabe o que está dentro do limite, o que passa é recusado com o uso de
// verdade (e não com 0, como no cache vazio de um aparelho novo), e sem rede o cadastro é recusado com o motivo.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { centavos } from '@plataforma/dominio/dinheiro';
import { EMPRESA, criarAparelho, limparEmulador, type Aparelho } from './suporte';

const PLANO_DE_UM_PRODUTO = { limites: { produtos: 1 }, recursos: {} };

let a: Aparelho;

beforeAll(() => {
  a = criarAparelho(undefined, { assinatura: PLANO_DE_UM_PRODUTO });
});
afterAll(async () => {
  await a.encerrar();
});
beforeEach(() => limparEmulador());

describe('limites do plano no servidor (F14-T03.b)', () => {
  it('cabe um produto; o segundo é recusado com o uso lido no servidor', async () => {
    const primeiro = await a.sessao.repositorios.produtos.criar({ nome: 'Pin', precoCentavos: centavos(500) });
    expect(primeiro.ok).toBe(true);
    expect(await a.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 1 });

    const segundo = await a.sessao.repositorios.produtos.criar({ nome: 'Botton', precoCentavos: centavos(300) });
    expect(segundo).toMatchObject({
      ok: false,
      erro: { codigo: 'limite.excedido', detalhes: { recurso: 'produtos', limite: 1, uso: 1 } },
    });
    expect(await a.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 1 });
  });

  it('sem rede, o cadastro com limite é recusado com limite.semConexao, sem gravar', async () => {
    await a.semRede();
    try {
      const r = await a.sessao.repositorios.produtos.criar({ nome: 'Pin', precoCentavos: centavos(500) });
      expect(r).toMatchObject({ ok: false, erro: { codigo: 'limite.semConexao', detalhes: { recurso: 'produtos' } } });
    } finally {
      await a.comRede();
    }
    expect(await a.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 0 });
  });
});
