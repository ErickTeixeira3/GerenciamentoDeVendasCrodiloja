// O formulário da promoção (F13-T04; REGRA-23 a REGRA-29; D-97, B): a promoção gravada volta igual depois de aberta e
// salva (o desconto em centavos ou bp, digitado em reais ou em %, D-81), e "todas as origens" é `null`, sem o
// sentinela `['todas']`.
import { describe, expect, it } from 'vitest';

import { dadosDaPromocao, pct, promocaoDeTeste, reais } from '../../../../../../tests/suporte/entidades';
import { formularioInicial, promocaoParaGravar } from './formularioDaPromocao';

describe('formulário da promoção', () => {
  it('a promoção gravada volta igual, em % ou em reais', () => {
    const combo = { nome: 'Combo', modoAplicacao: 'atingiu', desconto: pct(12.5), origemIds: ['o1'] } as const;
    expect(promocaoParaGravar(formularioInicial(promocaoDeTeste('x', combo)))).toEqual({
      ok: true,
      promocao: dadosDaPromocao(combo),
    });
    const emReais = promocaoDeTeste('y', { desconto: reais(2.55), ativo: false });
    expect(promocaoParaGravar(formularioInicial(emReais))).toEqual({
      ok: true,
      promocao: dadosDaPromocao({ desconto: reais(2.55), ativo: false }),
    });
  });

  it('todas as origens: `null` ao gravar, também quando a lista gravada está vazia', () => {
    const f = formularioInicial(promocaoDeTeste('z', { origemIds: [] }));
    expect(f.todasOrigens).toBe(true);
    const r = promocaoParaGravar(f);
    expect(r.ok && r.promocao.origemIds).toBeNull();
  });
});
