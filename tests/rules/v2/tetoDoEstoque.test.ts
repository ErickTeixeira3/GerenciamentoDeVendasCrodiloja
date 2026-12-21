// O teto do `estoqueDelta` contra o limite de 1.000 expressões por documento das regras (F11-T02, D-88; RSK-24),
// medido no emulador, que aplica o limite: o lote que passa dele é negado. Quem chega no limite é o
// `Estoques/{depósito}`, que confere todas as variantes da operação numa avaliação só (R-0198: só com a conferência do
// depósito, 15 entradas com o desenrolar até 60; só com a da auditoria, 20). Aqui, as regras são geradas com a
// conferência desenrolada um bloco além do teto, e o teste acha a maior venda (um depósito) que o emulador aceita: ela
// tem de passar do teto, e o teto tem de comportar a edição que muda de depósito a maior venda real. A medida sai no
// `console.info` (com `--silent=false`).
import { afterAll, beforeAll, expect, it } from 'vitest';

import { TETO_DO_ESTOQUE_DELTA } from '@plataforma/infra/esquemas/plataforma';

import { BLOCO_DO_ESTOQUE } from '../../../scripts/rules/montar';
import { montarRegrasV2 } from '../../../scripts/rules/regrasV2';
import { carrinho, gravarLoteDaVenda, ITENS_DA_MAIOR_VENDA } from './loteDaVenda';
import { sementeDasOperacoes } from './operacoes';
import { banco, encerrarAmbiente, iniciarAmbiente, semear, VENDEDOR } from './suporte';

const DESENROLADO = TETO_DO_ESTOQUE_DELTA + BLOCO_DO_ESTOQUE;

beforeAll(() => iniciarAmbiente('teto', montarRegrasV2(process.cwd(), { tetoDoEstoque: DESENROLADO }).texto));
afterAll(() => encerrarAmbiente());

async function aceita(itens: number): Promise<boolean> {
  await semear(sementeDasOperacoes());
  return gravarLoteDaVenda(banco(VENDEDOR), { uid: VENDEDOR, vendaId: `v${itens}`, itens: carrinho(itens) }).then(
    () => true,
    () => false,
  );
}

it('um depósito confere mais entradas que o teto, e o teto comporta a maior venda real mudando de depósito', async () => {
  expect(TETO_DO_ESTOQUE_DELTA).toBeGreaterThanOrEqual(2 * ITENS_DA_MAIOR_VENDA);
  expect(await aceita(TETO_DO_ESTOQUE_DELTA)).toBe(true);
  // A maior aceita, entre o teto e o fim do bloco a mais (busca binária: lo é aceita, hi não, ou é o fim).
  let lo = TETO_DO_ESTOQUE_DELTA;
  let hi = DESENROLADO + 1;
  while (hi - lo > 1) {
    const meio = Math.floor((lo + hi) / 2);
    if (await aceita(meio)) lo = meio;
    else hi = meio;
  }
  console.info(
    `Teto do estoqueDelta (F11-T02): teto ${TETO_DO_ESTOQUE_DELTA}; com o desenrolar até ${DESENROLADO}, ` +
      `o emulador aceita até ${lo} entradas num depósito (maior venda real: ${ITENS_DA_MAIOR_VENDA}).`,
  );
  expect(lo).toBeGreaterThan(TETO_DO_ESTOQUE_DELTA);
}, 120_000);
