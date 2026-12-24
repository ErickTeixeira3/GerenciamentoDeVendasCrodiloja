// Teste diferencial do `checkout@1` (F2-T06, F2-T09): o motor do domínio dá os mesmos valores que os cálculos do PDV
// de hoje, copiados sem mudança em tests/referencia/v1/checkout.js, em carrinhos, promoções, configurações de
// pagamento, regras e estados do campo de desconto gerados pelo fast-check (sem dados reais).
//
// Diferenças explicadas (só estas três, plano §5.6: o domínio arredonda cada passo em centavos):
// 1. quando algum percentual do caminho (promoção, desconto da forma, desconto do campo em %, comissão ou taxa) cai
//    exatamente em meio centavo, o float de hoje às vezes arredonda para baixo e o domínio arredonda para cima. Só
//    nesse caso aceita-se até 2 centavos nos valores que dependem dele (o total e o líquido herdam a diferença);
// 2. quando o desconto do campo em % dá fração de centavo, hoje a comissão e a taxa em % são calculadas sobre o total
//    sem arredondar (por exemplo 66,463353) e o domínio usa o total gravado (66,46). Só nesse caso aceita-se 1 centavo
//    na comissão, na taxa e no líquido;
// 3. quando a promoção zera o carrinho, o float de hoje pode deixar um resto menor que meio centavo (5 × 0,17 dá
//    0,8500000000000001; menos 0,85 sobra 1e-16). O desconto da forma sobre esse resto é positivo e a natureza vira
//    `COMBINADO`; no domínio o resto é 0 e a natureza é `PROMOCAO_AUTOMATICA`. Os valores são iguais. Só nesse caso
//    aceita-se a natureza diferente, também no documento (R-0063).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { centavosDeReais, bpDePercentual, type Ajuste } from '../../../src/plataforma/dominio/dinheiro';
import { configDePagamentosDeLegado } from '../../../scripts/migrations/lib/v1/pagamentos';
import { regraDeLegado } from '../../../scripts/migrations/lib/v1/precificacao';
import { promocaoDeLegado } from '../../../scripts/migrations/lib/v1/promocoes';
import {
  calcularCheckoutV1,
  linhaParaPromocao,
  type CampoDeDesconto,
  type ItemDoCarrinho,
} from '../../../src/modulos/vendas/publico/dominio';
import { vendaDoPdvV1 } from '../../../scripts/migrations/lib/v1/vendaDoPdv';
import { checkoutReferenciaV1 } from '../../referencia/v1/checkout.js';
import { caiEmMeioCentavo, percentualCaiEmMeioCentavo } from './suporte/meioCentavo';

const ids = fc.constantFrom('a', 'b', 'c');
const reais = fc.integer({ min: 0, max: 20_000 }).map((c) => c / 100);
const percentual = fc.integer({ min: 0, max: 10_000 }).map((c) => c / 100);
const itemV1 = fc
  .record({
    produtoId: ids,
    categoriaId: fc.oneof(ids, fc.constant('')),
    colecaoId: fc.oneof(ids, fc.constant('')),
    quantidade: fc.integer({ min: 1, max: 6 }),
    precoUnitario: reais,
  })
  .map((i) => ({ ...i, subtotal: i.quantidade * i.precoUnitario }));
const promocaoV1 = fc.record({
  nome: fc.constant('P'),
  ativo: fc.constantFrom(true, false),
  tipoAlvo: fc.constantFrom('geral', 'categoria', 'produto'),
  alvoIds: fc.array(ids, { maxLength: 2 }),
  quantidadeMinima: fc.constantFrom(1, 2, 3),
  modoAplicacao: fc.constantFrom('lote', 'atingiu'),
  tipoDesconto: fc.constantFrom('val', 'pct'),
  valorDesconto: fc.oneof(
    fc.integer({ min: 0, max: 5000 }).map((c) => c / 100),
    fc.integer({ min: 0, max: 50 }),
  ),
  origemIds: fc.constantFrom(undefined, ['feira'], ['outra']),
});
const ajusteV1 = fc.record({
  ativo: fc.boolean(),
  tipo: fc.constantFrom('pct', 'val'),
  valor: fc.oneof(percentual, reais),
});
const formaV1 = fc.oneof(
  fc.record({ taxa: ajusteV1, desconto: ajusteV1 }),
  fc.record({ taxa: ajusteV1 }),
  ajusteV1, // formato antigo: o desconto direto na forma
);
const configV1 = fc.record({ pix: formaV1, dinheiro: formaV1 }, { requiredKeys: [] });
const regraV1 = fc.option(
  fc.record({
    id: fc.constant('r1'),
    origemId: fc.constant('feira'),
    comissaoPadrao: fc.option(fc.record({ tipo: fc.constantFrom('pct', 'val'), valor: fc.oneof(percentual, reais) }), {
      nil: undefined,
    }),
    descontoPadrao: fc.record({
      tipo: fc.constantFrom('pct', 'val'),
      valor: fc.integer({ min: 1, max: 5000 }).map((c) => c / 100),
    }),
  }),
  { nil: null },
);
const campoV1 = fc.oneof(
  fc.constant({ modo: 'AUTO' as const }),
  fc.record({
    modo: fc.constant('MANUAL' as const),
    tipo: fc.constantFrom('val', 'pct'),
    valor: fc.oneof(reais, percentual),
  }),
  fc.constant({ modo: 'REGRA_ORIGEM' as const }),
);

const ajusteDoV1 = (tipo: string, valor: number): Ajuste =>
  tipo === 'pct'
    ? { modo: 'percentual', bp: bpDePercentual(valor) }
    : { modo: 'valor', centavos: centavosDeReais(valor) };
const c = (reaisDeHoje: number) => Math.round(reaisDeHoje * 100);
/** O documento gravado sem os itens, com cada número em centavos (ou só a forma: números viram 0). */
const semItens = ({ itens: _itens, ...resto }: Record<string, unknown>) => resto;
const emCentavos = (v: unknown, soForma: boolean): unknown => {
  if (typeof v === 'number') return soForma ? 0 : Math.round(v * 100);
  if (Array.isArray(v)) return v.map((x) => emCentavos(x, soForma));
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, emCentavos(x, soForma)]));
  }
  return v;
};
const bpDe = (a: Ajuste | null) => (a?.modo === 'percentual' ? a.bp : null);
/** Um desconto automático de hoje positivo, mas menor que meio centavo (resto de float). */
const restoDeFloat = (...valores: number[]) => valores.some((v) => v > 0 && c(v) === 0);
const comNatureza = (doc: Record<string, unknown>, natureza: string) => ({
  ...doc,
  auditoriaDesconto: { ...(doc['auditoriaDesconto'] as Record<string, unknown>), natureza },
});

/** O contraexemplo do resto de float (R-0063), sempre testado. */
const RESTO_DE_FLOAT = [
  [
    { produtoId: 'a', categoriaId: '', colecaoId: 'a', quantidade: 5, precoUnitario: 0.17, subtotal: 5 * 0.17 },
    { produtoId: 'a', categoriaId: 'a', colecaoId: '', quantidade: 1, precoUnitario: 0, subtotal: 0 },
  ],
  [
    {
      nome: 'P',
      ativo: true,
      tipoAlvo: 'geral',
      alvoIds: [],
      quantidadeMinima: 1,
      modoAplicacao: 'lote',
      tipoDesconto: 'val',
      valorDesconto: 1,
      origemIds: undefined,
    },
  ],
  { dinheiro: { taxa: { ativo: false, tipo: 'pct', valor: 0 }, desconto: { ativo: true, tipo: 'val', valor: 0.01 } } },
  'dinheiro',
  null,
  { modo: 'AUTO' },
] as const;

describe('checkout@1: domínio × PDV de hoje', () => {
  it('mesmos valores, salvo o meio centavo explicado', () => {
    fc.assert(
      fc.property(
        fc.array(itemV1, { minLength: 1, maxLength: 5 }),
        fc.array(promocaoV1, { maxLength: 3 }),
        configV1,
        fc.constantFrom('pix', 'dinheiro', 'credito'),
        regraV1,
        campoV1,
        (cart, docsPromo, paymentDiscounts, paymentMethod, regraDoc, campoGerado) => {
          const promotions = docsPromo.map((d, i) => ({ ...d, id: `p${i}` }));
          const currentEvent = { id: 'feira', nome: 'Feira' };
          const regra = regraDoc ? regraDeLegado(regraDoc) : null;
          const contexto = {
            origemId: 'feira',
            regra,
            promocoes: promotions.map(promocaoDeLegado),
            pagamentos: configDePagamentosDeLegado(paymentDiscounts),
            formaId: paymentMethod,
          };
          const itens: ItemDoCarrinho[] = cart.map((i) => ({
            produtoId: i.produtoId,
            nome: 'X',
            quantidade: i.quantidade,
            preco: {
              precoUnitarioCentavos: centavosDeReais(i.precoUnitario),
              precoTabelaCentavos: centavosDeReais(i.precoUnitario),
              origemPreco: 'TABELA',
              regraId: null,
              regraNome: null,
            },
            precoCustoCentavos: centavosDeReais(0),
            categoriaId: i.categoriaId || null,
            colecaoId: i.colecaoId || null,
          }));

          // O estado do campo, nos dois lados.
          const automaticoHoje = checkoutReferenciaV1({
            cart,
            promotions,
            currentEvent,
            paymentDiscounts,
            paymentMethod,
            discount: 0,
            discountType: 'val',
            currentPriceRule: regraDoc,
            isManuallyEdited: false,
            discountOriginMode: 'AUTO',
          }).totalAutoDiscount;
          let entradaHoje: { discount: number; discountType: string };
          let campo: CampoDeDesconto;
          if (campoGerado.modo === 'AUTO') {
            entradaHoje = { discount: automaticoHoje, discountType: 'val' };
            campo = {
              entrada: { modo: 'valor', centavos: centavosDeReais(automaticoHoje) },
              editado: false,
              automaticoAnterior: centavosDeReais(automaticoHoje),
              modo: 'AUTO',
            };
          } else if (campoGerado.modo === 'MANUAL') {
            entradaHoje = { discount: campoGerado.valor, discountType: campoGerado.tipo };
            campo = {
              entrada: ajusteDoV1(campoGerado.tipo, campoGerado.valor),
              editado: true,
              automaticoAnterior: centavosDeReais(0),
              modo: 'MANUAL',
            };
          } else {
            const dp = regraDoc?.descontoPadrao ?? { tipo: 'val', valor: 0 };
            entradaHoje = { discount: dp.valor, discountType: dp.tipo || 'pct' };
            campo = {
              entrada: ajusteDoV1(dp.tipo, dp.valor),
              editado: true,
              automaticoAnterior: centavosDeReais(0),
              modo: 'REGRA_ORIGEM',
            };
          }
          const hoje = checkoutReferenciaV1({
            cart,
            promotions,
            currentEvent,
            paymentDiscounts,
            paymentMethod,
            ...entradaHoje,
            currentPriceRule: regraDoc,
            isManuallyEdited: campo.editado,
            discountOriginMode: campo.modo,
          });
          const novo = calcularCheckoutV1(itens, contexto, campo);

          // Algum percentual do caminho cai em meio centavo?
          const linhas = itens.map(linhaParaPromocao);
          const restante = Math.max(0, novo.subtotalCentavos - novo.promocoesCentavos);
          const meio =
            contexto.promocoes.some((p) => caiEmMeioCentavo(p, linhas)) ||
            percentualCaiEmMeioCentavo(restante, bpDe(novo.ajusteDaForma) ?? 0) ||
            percentualCaiEmMeioCentavo(novo.subtotalCentavos, bpDe(campo.entrada) ?? 0) ||
            percentualCaiEmMeioCentavo(novo.totalCentavos, bpDe(regra?.comissao ?? null) ?? 0) ||
            percentualCaiEmMeioCentavo(novo.totalCentavos, bpDe(novo.taxaDaForma) ?? 0);
          const tolerancia = meio ? 2 : 0;
          const bpDoCampo = bpDe(campo.entrada);
          const fracao = bpDoCampo !== null && (novo.subtotalCentavos * bpDoCampo) % 10_000 !== 0;
          const doTotal = new Set(['comissao', 'taxa', 'liquido']);
          const limite = (nome: string) => Math.max(tolerancia, fracao && doTotal.has(nome) ? 1 : 0);

          const pares: [string, number, number][] = [
            ['promocoes', c(hoje.promoDiscountAmount), novo.promocoesCentavos],
            ['forma', c(hoje.paymentDiscountAmount), novo.formaCentavos],
            ['automatico', c(hoje.totalAutoDiscount), novo.automaticoCentavos],
            ['subtotal', c(hoje.salePayload.subtotal), novo.subtotalCentavos],
            ['desconto', c(hoje.salePayload.desconto), novo.descontoCentavos],
            ['total', c(hoje.salePayload.valorTotal), novo.totalCentavos],
            ['comissao', c(hoje.comissaoCalculada), novo.comissaoCentavos],
            ['taxa', c(hoje.taxaCalculada), novo.taxaCentavos],
            ['liquido', c(hoje.salePayload.valorLiquido), novo.liquidoCentavos],
          ];
          const problemas = pares
            .filter(([nome, a, n]) => Math.abs(a - n) > limite(nome))
            .map(([nome, a, n]) => `${nome}: ${a} → ${n}`);
          const resto = restoDeFloat(hoje.promoDiscountAmount, hoje.paymentDiscountAmount);
          if (hoje.naturezaDesconto !== novo.natureza && tolerancia === 0 && !resto) {
            problemas.push(`natureza: ${hoje.naturezaDesconto} → ${novo.natureza}`);
          }
          if (Boolean(hoje.auditoriaDesconto.descontoFormaPagamento) !== (novo.ajusteDaForma !== null)) {
            problemas.push('auditoria: desconto da forma');
          }
          if (Boolean(hoje.auditoriaDesconto.descontoRegraOrigem) !== (novo.descontoDaRegra !== null)) {
            problemas.push('auditoria: desconto da regra');
          }
          if (Boolean(hoje.salePayload.taxaPagamentoConfig) !== (novo.taxaDaForma !== null)) {
            problemas.push('taxa: configuração gravada');
          }

          // O documento da venda (F2-T10a): mesmos campos e, sem diferença explicada, os mesmos valores.
          const gravado = vendaDoPdvV1(itens, campo, novo, {
            origem: currentEvent,
            deposito: { depositoId: null, depositoNome: null },
            regra,
            formaId: paymentMethod,
            observacoes: '',
            criadoPor: '',
          });
          const soForma = tolerancia > 0 || fracao;
          const docHoje = emCentavos(
            semItens(resto ? comNatureza(hoje.salePayload, novo.natureza) : hoje.salePayload),
            soForma,
          );
          const docNovo = emCentavos(semItens(gravado), soForma);
          if (JSON.stringify(docHoje) !== JSON.stringify(docNovo)) {
            problemas.push(`documento: ${JSON.stringify(docHoje)} → ${JSON.stringify(docNovo)}`);
          }
          expect(problemas).toEqual([]);
        },
      ),
      { numRuns: 3000, examples: [RESTO_DE_FLOAT as never] },
    );
  }, 60_000); // 3.000 casos: com a cobertura ligada e a máquina carregada, passa dos 5 s padrão
});
