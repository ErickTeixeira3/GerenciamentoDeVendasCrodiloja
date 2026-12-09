// Teste diferencial (F2-T04, F2-T09): as promoções do domínio dão o mesmo desconto que o código de hoje, copiado sem
// mudança em tests/referencia/v1/promocoes.js, em carrinhos e promoções gerados pelo fast-check (sem dados reais).
//
// Diferença explicada: o código de hoje arredonda em float (`Math.round(x * 100) / 100`). Quando o valor exato cai
// em meio centavo, o float às vezes fica um pouco abaixo (10% de R$ 0,35 = 0,035 → 0,03); o domínio, em inteiros, arredonda para cima
// (0,04). Nesse caso, e só nele, aceita-se 1 centavo a mais no domínio.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  calcularPromocoesV1,
  linhaDeItemV1,
  promocaoDeLegado,
  type LinhaParaPromocao,
  type Promocao,
} from '../../../src/modulos/promocoes/publico/dominio';
import { calculateCartPromotions } from '../../referencia/v1/promocoes.js';

const ids = fc.constantFrom('a', 'b', 'c');
const item = fc
  .record({
    produtoId: ids,
    categoriaId: fc.oneof(ids, fc.constant('')),
    colecaoId: fc.oneof(ids, fc.constant('')),
    quantidade: fc.integer({ min: 1, max: 12 }),
    precoCentavos: fc.integer({ min: 0, max: 20_000 }),
  })
  .map(({ precoCentavos, ...i }) => ({
    ...i,
    precoUnitario: precoCentavos / 100,
    subtotal: i.quantidade * (precoCentavos / 100),
  }));
const promocaoV1 = fc.record(
  {
    nome: fc.constant('P'),
    ativo: fc.constantFrom(true, false, undefined),
    tipoAlvo: fc.constantFrom('geral', 'categoria', 'colecao', 'produto', undefined),
    alvoIds: fc.array(ids, { maxLength: 2 }),
    quantidadeMinima: fc.constantFrom(1, 2, 3, 5, '3', undefined, 0),
    modoAplicacao: fc.constantFrom('lote', 'atingiu', undefined),
    tipoDesconto: fc.constantFrom('val', 'pct', undefined),
    valorDesconto: fc.oneof(
      fc.integer({ min: 0, max: 3000 }).map((c) => c / 100),
      fc.integer({ min: 0, max: 100 }),
    ),
    origemIds: fc.constantFrom(undefined, [], ['todas'], ['feira'], ['outra']),
  },
  { requiredKeys: ['nome'] },
);

/** O valor exato do desconto da promoção cai em meio centavo? (o único caso de diferença aceito) */
function caiEmMeioCentavo(p: Promocao, linhas: readonly LinhaParaPromocao[]): boolean {
  if (p.desconto.modo !== 'percentual') return false;
  const doAlvo = linhas.filter((l) =>
    p.tipoAlvo === 'geral'
      ? true
      : p.tipoAlvo === 'produto'
        ? p.alvoIds.includes(l.produtoId)
        : p.alvoIds.includes((p.tipoAlvo === 'categoria' ? l.categoriaId : l.colecaoId) ?? ''),
  );
  const q = doAlvo.reduce((t, l) => t + l.quantidade, 0);
  const s = doAlvo.reduce((t, l) => t + l.subtotalCentavos, 0);
  const m = p.quantidadeMinima;
  const [num, den] =
    p.modoAplicacao === 'lote' ? [s * m * Math.floor(q / m) * p.desconto.bp, q * 10_000] : [s * p.desconto.bp, 10_000];
  return (num % den) * 2 === den;
}

describe('promoções: domínio × código de hoje', () => {
  it('mesmo desconto por promoção, salvo o meio centavo explicado', () => {
    fc.assert(
      fc.property(
        fc.array(item, { maxLength: 6 }),
        fc.array(promocaoV1, { maxLength: 4 }),
        fc.constantFrom('feira', ''),
        (carrinho, docs, origem) => {
          const comIds = docs.map((d, i) => ({ ...d, id: `p${i}` }));
          const antigo = calculateCartPromotions(carrinho, comIds, origem);
          const linhas = carrinho.map(linhaDeItemV1);
          const promocoes = comIds.map(promocaoDeLegado);
          const novo = calcularPromocoesV1(linhas, promocoes, origem || null);
          let diferencaTotal = 0;
          const problemas: string[] = [];
          for (const p of promocoes) {
            const original = antigo.appliedPromotions.find((x: { id: string }) => x.id === p.id);
            const aplicada = novo.aplicadas.find((x) => x.id === p.id);
            const a = Math.round((original?.discount ?? 0) * 100);
            const n = aplicada?.descontoCentavos ?? 0;
            if (n !== a && !(n - a === 1 && caiEmMeioCentavo(p, linhas))) problemas.push(`${p.id}: ${a} → ${n}`);
            if (
              original &&
              aplicada &&
              (aplicada.quantidadeCasada !== original.matchingQty || aplicada.multiplicador !== original.multiplier)
            ) {
              problemas.push(`${p.id}: quantidade ou multiplicador`);
            }
            diferencaTotal += n - a;
          }
          expect(problemas).toEqual([]);
          expect(novo.totalCentavos - Math.round(antigo.totalDiscount * 100)).toBe(diferencaTotal);
        },
      ),
      { numRuns: 3000 },
    );
  });

  it('caso conhecido de meio centavo: 10% de R$ 0,35 → hoje R$ 0,03; no domínio R$ 0,04', () => {
    const carrinho = [{ produtoId: 'a', categoriaId: 'c', colecaoId: '', quantidade: 1, subtotal: 0.35 }];
    const doc = {
      id: 'p',
      nome: 'P',
      tipoAlvo: 'geral',
      quantidadeMinima: 1,
      modoAplicacao: 'atingiu',
      tipoDesconto: 'pct',
      valorDesconto: 10,
    };
    expect(calculateCartPromotions(carrinho, [doc]).totalDiscount).toBe(0.03);
    expect(calcularPromocoesV1(carrinho.map(linhaDeItemV1), [promocaoDeLegado(doc)], null).totalCentavos).toBe(4);
  });
});
