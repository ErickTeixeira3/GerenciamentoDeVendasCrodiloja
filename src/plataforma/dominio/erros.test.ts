import { describe, expect, it } from 'vitest';
import {
  comoErroApp,
  ERRO_INESPERADO,
  ehErroApp,
  erroApp,
  exigirExistente,
  falha,
  resultadoDe,
  sucesso,
} from './erros';

describe('Result e ErroApp (D-72)', () => {
  it('sucesso e falha', () => {
    expect(sucesso(3)).toEqual({ ok: true, valor: 3 });
    expect(falha(erroApp('acesso.negado'))).toEqual({ ok: false, erro: { codigo: 'acesso.negado' } });
  });

  it('erroApp guarda detalhes e causa só quando informados', () => {
    const causa = new Error('x');
    expect(erroApp('venda.cancelada', { detalhes: { vendaId: 'v1' }, causa })).toEqual({
      codigo: 'venda.cancelada',
      detalhes: { vendaId: 'v1' },
      causa,
    });
    expect(Object.keys(erroApp(ERRO_INESPERADO))).toEqual(['codigo']);
  });

  it.each([
    [erroApp('acesso.negado'), true],
    [{ codigo: 'concorrencia.conflito', outro: 1 }, true],
    [{ codigo: 'semponto' }, false],
    [{ codigo: 3 }, false],
    [{ code: 'permission-denied' }, false],
    [null, false],
    ['acesso.negado', false],
  ])('ehErroApp(%j) = %s', (valor, esperado) => {
    expect(ehErroApp(valor)).toBe(esperado);
  });
});

describe('resultadoDe (F14-T05, AF-31)', () => {
  it('o valor lido, também "não existe", é um sucesso', async () => {
    expect(await resultadoDe(Promise.resolve({ nome: 'Loja' }))).toEqual(sucesso({ nome: 'Loja' }));
    expect(await resultadoDe(Promise.resolve(null))).toEqual(sucesso(null));
  });

  it('a falha volta com o motivo: o ErroApp lançado passa, e o resto vira inesperado com a causa', async () => {
    const semRede = erroApp('rede.indisponivel');
    expect(await resultadoDe(Promise.reject(semRede))).toEqual(falha(semRede));
    const causa = new Error('quebrou');
    expect(await resultadoDe(Promise.reject(causa))).toEqual(falha(erroApp(ERRO_INESPERADO, { causa })));
    expect(comoErroApp(semRede)).toBe(semRede);
  });

  it('exigirExistente: o achado passa, "não existe" vira documento.inexistente e a falha passa como veio', () => {
    const semRede = erroApp('rede.indisponivel');
    expect(exigirExistente(sucesso({ nome: 'Loja' }))).toEqual(sucesso({ nome: 'Loja' }));
    expect(exigirExistente(sucesso(null))).toEqual(falha(erroApp('documento.inexistente')));
    expect(exigirExistente(falha(semRede))).toEqual(falha(semRede));
  });
});
