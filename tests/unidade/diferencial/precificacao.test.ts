// Teste diferencial (F2-T03, F2-T09): o preço unitário do domínio é o mesmo do código de hoje, copiado sem mudança
// em tests/referencia/v1/precos.js, para produtos e regras gerados pelo fast-check (sem dados reais).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { resolverPrecoUnitario } from '../../../src/modulos/precificacao/publico/dominio';
import {
  itemPrecificavelDeProdutoV1,
  origemPrecoV1,
  regraDeLegado,
} from '../../../scripts/migrations/lib/v1/precificacao';
import { getEffectiveProductPriceDetails } from '../../referencia/v1/precos.js';
import { REGISTROS } from '../../suporte/registros';

const ids = fc.constantFrom('a', 'b', 'c');
const reais = fc.integer({ min: 0, max: 100_000 }).map((c) => c / 100);
const precoGravado = fc.oneof(reais, fc.constant(null), fc.constant(-5), fc.constant('abc'), reais.map(String));
const mapa = fc.dictionary(ids, precoGravado, { maxKeys: 3 });
const produto = fc.record({
  id: ids,
  preco: fc.oneof(reais, reais.map(String), fc.constant(undefined)),
  categoriaId: fc.oneof(ids, fc.constant('')),
  colecaoId: fc.oneof(ids, fc.constant('')),
});
const regra = fc.option(
  fc.record({
    id: fc.oneof(fc.constant('r1'), fc.constant('')),
    origemNome: fc.oneof(fc.constant('Feira'), fc.constant('')),
    ativo: fc.oneof(fc.constant(true), fc.constant(false), fc.constant(undefined)),
    precosPorProduto: mapa,
    precosPorColecao: mapa,
    precosPorCategoria: mapa,
  }),
  { nil: null },
);

describe('preço unitário: domínio × código de hoje', () => {
  it('mesmo preço, mesma origem do preço e mesma regra', () => {
    fc.assert(
      fc.property(produto, regra, (p, r) => {
        const antigo = getEffectiveProductPriceDetails(p, r);
        const novo = resolverPrecoUnitario(
          itemPrecificavelDeProdutoV1(p),
          r ? regraDeLegado(r) : null,
          REGISTROS.elosDePreco,
        );
        expect(novo.precoUnitarioCentavos).toBe(Math.round(antigo.precoEfetivo * 100));
        expect(novo.precoTabelaCentavos).toBe(Math.round(antigo.precoOriginal * 100));
        expect(origemPrecoV1(novo.origemPreco)).toBe(antigo.origemPreco);
        expect(novo.regraId).toBe(antigo.regraPrecoId);
        expect(novo.regraNome).toBe(antigo.regraPrecoNome);
      }),
      { numRuns: 2000 },
    );
  });

  it('produto ausente: o código de hoje devolve a tabela zerada', () => {
    expect(getEffectiveProductPriceDetails(null, null)).toMatchObject({
      precoEfetivo: 0,
      origemPreco: 'TABELA_PADRAO',
    });
  });
});
