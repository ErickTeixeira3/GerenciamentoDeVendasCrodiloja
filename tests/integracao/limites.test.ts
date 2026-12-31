// Limites do plano no emulador (F14-T03.b; AF-28; plano §4.6, passos 1 e 5): com limite para o cadastro, o caso de uso
// lê o `Uso/atual` no servidor antes de gravar. Cabe o que está dentro do limite, o que passa é recusado com o uso de
// verdade (e não com 0, como no cache vazio de um aparelho novo), e sem rede o cadastro é recusado com o motivo.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { centavos } from '@plataforma/dominio/dinheiro';
import { sucesso } from '@plataforma/dominio/erros';
import { EMPRESA, criarAparelho, limparEmulador, type Aparelho } from './suporte';

/** Um de cada: a empresa da semente já tem a loja e o titular (F15-T05.h, AF-75). */
const PLANO_DE_UM = { limites: { produtos: 1, lojas: 1, membros: 1 }, recursos: {} };

let a: Aparelho;

beforeAll(() => {
  a = criarAparelho(undefined, { assinatura: PLANO_DE_UM });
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

  it('a segunda loja é recusada: nem a loja, nem a situação dela na empresa, nem o uso mudam (F15-T05.h, AF-75)', async () => {
    const r = await a.sessao.repositorios.empresa.criarLoja({ nome: 'Filial', lojaId: 'filial' });
    expect(r).toMatchObject({
      ok: false,
      erro: { codigo: 'limite.excedido', detalhes: { recurso: 'lojas', limite: 1, uso: 1 } },
    });
    expect(await a.ler(`${EMPRESA}/Lojas/filial`)).toBeNull();
    expect((await a.ler(EMPRESA))?.['situacaoLojas']).toEqual({ principal: 'ativa' });
    expect(await a.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ lojas: 1 });
  });

  it('o segundo membro ativo é recusado; inativo, ele não conta, e só não pode ser ativado (F15-T05.h, AF-75)', async () => {
    const membro = { uid: 'u-vend', nome: 'Vendedor', papelEmpresa: null, lojas: { principal: 'vendedor' as const } };
    const salvar = (ativo: boolean) =>
      a.sessao.repositorios.equipe.salvarMembro({ ...membro, ativo }, () => sucesso(undefined));
    const recusa = {
      ok: false,
      erro: { codigo: 'limite.excedido', detalhes: { recurso: 'membros', limite: 1, uso: 1 } },
    };
    expect(await salvar(true)).toMatchObject(recusa);
    expect(await a.ler(`${EMPRESA}/Membros/u-vend`)).toBeNull();

    expect(await salvar(false)).toEqual({ ok: true, valor: undefined });
    expect(await salvar(true)).toMatchObject(recusa);
    expect(await a.ler(`${EMPRESA}/Membros/u-vend`)).toMatchObject({ ativo: false, versao: 1 });
    expect(await a.ler(`${EMPRESA}/Uso/atual`)).toMatchObject({ membros: 1 });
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
