import { describe, expect, it } from 'vitest';

import { ehSituacaoValida, validarMotivoDeAcesso } from './acessoPlataforma';

describe('admin/dominio/acessoPlataforma (F8-T12)', () => {
  it('valida situações da empresa e motivo obrigatório para AcessoDaPlataforma (D-71)', () => {
    expect(ehSituacaoValida('ativa')).toBe(true);
    expect(ehSituacaoValida('em_teste')).toBe(true);
    expect(ehSituacaoValida('suspensa')).toBe(true);
    expect(ehSituacaoValida('encerrada')).toBe(true);
    expect(ehSituacaoValida('outra')).toBe(false);

    expect(validarMotivoDeAcesso('  ')).toEqual({ ok: false });
    expect(validarMotivoDeAcesso('ab')).toEqual({ ok: false });
    expect(validarMotivoDeAcesso('  Suporte chamado #123  ')).toEqual({ ok: true, motivo: 'Suporte chamado #123' });
  });
});
