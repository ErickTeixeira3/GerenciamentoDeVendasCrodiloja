// O formulário da regra (F13-T04; REGRA-09 a REGRA-17; D-97, B): a regra gravada volta igual depois de aberta e salva
// (centavos e bp sem perda, digitados em reais e em %, D-81), e a nova nasce na 1ª origem sem regra, com o nome padrão
// e só os preços maiores que zero.
import { describe, expect, it } from 'vitest';

import { dadosDaRegra, origemDeTeste, pct, reais, regraDeTeste } from '../../../../../../tests/suporte/entidades';
import { formularioInicial, precosValidos, regraParaGravar } from './formularioDaRegra';

const ORIGENS = [origemDeTeste('o1', 'Feira'), origemDeTeste('o2', 'Loja')];
const DADOS = {
  nome: 'Feira de sábado',
  ativo: false,
  comissao: pct(12.5),
  descontoPadrao: reais(0.05),
  precosPorCategoria: { c1: 1999 },
  precosPorProduto: { p1: 5 },
};

describe('formulário da regra', () => {
  it('a regra gravada volta igual', () => {
    const regra = regraDeTeste('o1', DADOS);
    const r = regraParaGravar(formularioInicial(regra, ORIGENS, [regra]), ORIGENS, regra);
    expect(r).toEqual({ ok: true, nomeDaOrigem: 'Feira', regra: dadosDaRegra('o1', DADOS) });
  });

  it('nova: a 1ª origem sem regra, ativa e com o nome padrão; o preço zerado não conta', () => {
    const inicial = formularioInicial(null, ORIGENS, [regraDeTeste('o1')]);
    expect(inicial.origemId).toBe('o2');
    const precos = { ...inicial.precos, produtos: { p1: 'R$ 0,00', p2: 'R$ 3,50' } };
    expect(precosValidos(precos.produtos)).toBe(1);
    expect(regraParaGravar({ ...inicial, precos }, ORIGENS, null)).toEqual({
      ok: true,
      nomeDaOrigem: 'Loja',
      regra: dadosDaRegra('o2', { nome: 'Regra - Loja', precosPorProduto: { p2: 350 } }),
    });
  });
});
