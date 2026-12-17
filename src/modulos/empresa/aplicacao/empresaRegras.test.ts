import { describe, expect, it } from 'vitest';

import { PLANO_INTERNO, type PlanoDef } from '@plataforma/assinatura/assinatura';

import {
  aplicarPlanoNaAssinatura,
  montarDadosNovaEmpresa,
  montarDadosNovaLoja,
  montarUsoInicial,
  podeEncerrarLoja,
} from './empresaRegras';

const AGORA = new Date('2026-12-17T12:00:00Z');
const PLANO_TESTE: PlanoDef = {
  ...PLANO_INTERNO,
  nome: 'Básico',
  publico: true,
  testeDias: 14,
  limites: { ...PLANO_INTERNO.limites, lojas: 2, produtos: 200 },
};

describe('empresa/aplicacao/empresaRegras (F8-T09, F8-T12)', () => {
  it('monta empresa, loja, uso e valida encerramento e troca de plano', () => {
    const a = montarDadosNovaEmpresa(
      { empresaId: 'emp-1', nome: '  Loja Nova  ', titularUid: 'u1', titularNome: 'Ana', nomeDaLoja: 'Matriz' },
      'interno',
      PLANO_INTERNO,
      1,
      AGORA,
    );
    expect(a.lojaId).toBe('principal');
    expect(a.dados.situacao).toBe('ativa');

    const b = montarDadosNovaEmpresa(
      {
        empresaId: 'emp-2',
        nome: 'Beta',
        documento: '123',
        titularUid: 'u2',
        titularNome: 'Bia',
        lojaId: 'matriz',
        nomeDaLoja: 'Sede',
      },
      'basico',
      PLANO_TESTE,
      2,
      AGORA,
    );
    expect(b.dados.situacao).toBe('em_teste');
    expect(b.dados.assinatura.testeAte).not.toBeNull();

    expect(montarDadosNovaLoja({ nome: ' Filial ' }).nome).toBe('Filial');
    expect(montarUsoInicial().lojas).toBe(0);
    expect(podeEncerrarLoja({ principal: 'ativa' }, 'principal')).toBe(false);
    expect(podeEncerrarLoja({ principal: 'ativa', filial: 'ativa' }, 'filial')).toBe(true);
    expect(aplicarPlanoNaAssinatura('basico', PLANO_TESTE, 3, AGORA, null).planoId).toBe('basico');
  });
});
