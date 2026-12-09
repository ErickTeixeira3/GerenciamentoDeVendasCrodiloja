// Teste diferencial (F2-T07, F2-T09): a consulta de estoque do domínio é a mesma do código de hoje, copiado sem
// mudança em tests/referencia/v1/estoque.js, para produtos e depósitos gerados pelo fast-check (sem dados reais).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { consultarEstoqueV1, estoqueDoProdutoDeLegado } from '../../../src/modulos/estoque/publico/dominio';
import { getProductStock as getProductStockJs } from '../../referencia/v1/estoque.js';

// O JS infere `null` como tipo do 3º parâmetro (valor padrão); a referência aceita qualquer id.
const getProductStock = getProductStockJs as (produto: unknown, depositoId: unknown, padraoId: unknown) => number;

const deps = fc.constantFrom('loja', 'feira', 'casa');
const quantidade = fc.oneof(
  fc.integer({ min: -20, max: 50 }),
  fc.integer({ min: 0, max: 50 }).map(String),
  fc.constant(null),
  fc.constant('abc'),
);
const produto = fc.record(
  {
    estoque: fc.oneof(fc.integer({ min: -20, max: 80 }), fc.constant('12'), fc.constant(undefined), fc.constant('x')),
    estoquePorDeposito: fc.dictionary(deps, quantidade, { maxKeys: 3 }),
  },
  { requiredKeys: [] },
);

describe('diferencial: consulta de estoque v1', () => {
  it('igual ao getProductStock de hoje', () => {
    fc.assert(
      fc.property(
        fc.option(produto, { nil: null }),
        fc.oneof(deps, fc.constant('all'), fc.constant(null)),
        fc.option(deps, { nil: null }),
        (doc, depositoId, padraoId) => {
          const esperado = getProductStock(doc, depositoId, padraoId);
          const obtido = consultarEstoqueV1(doc ? estoqueDoProdutoDeLegado(doc) : null, depositoId, padraoId);
          expect(obtido).toBe(esperado);
        },
      ),
      { numRuns: 3000 },
    );
  });
});
