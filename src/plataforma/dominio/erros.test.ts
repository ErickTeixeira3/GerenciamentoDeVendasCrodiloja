import { describe, expect, it } from 'vitest';
import { ERRO_INESPERADO, ehErroApp, erroApp, falha, sucesso } from './erros';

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
