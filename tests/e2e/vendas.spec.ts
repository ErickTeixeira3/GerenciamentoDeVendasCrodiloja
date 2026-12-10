// Caracterização de Vendas (F0-T12): histórico, KPIs, cancelamento com estorno e edição.
import type { Page } from '@playwright/test';
import { D } from './suporte/dados';
import { entrar, expect, irPara, test } from './suporte/app';

const kpi = (page: Page, titulo: string) => page.getByText(titulo, { exact: true }).locator('xpath=..');
const filtroDeOrigem = (page: Page) => page.locator('select', { has: page.locator('option[value="ALL"]') });

async function abrirVendas(page: Page) {
  await entrar(page);
  await irPara(page, 'Vendas');
  await expect(kpi(page, 'FATURAMENTO TOTAL')).toContainText('R$ 23,00');
}

test('filtros de origem e período, KPIs e vendas canceladas fora da lista @VENHIS-01 @VENHIS-02 @VENHIS-04 @VENHIS-05 @VENHIS-06 @VENHIS-07 @DADOS-01 @DADOS-06', async ({
  page,
}) => {
  // Começa na origem atual (Alpha) e nos últimos 90 dias: só a venda de hoje.
  await abrirVendas(page);
  await expect(filtroDeOrigem(page)).toHaveValue(D.origemAlpha.id);
  await expect(page.getByText('1 pedido', { exact: true })).toBeVisible();
  await expect(page.getByText('3 un.', { exact: true })).toBeVisible();
  // Lucro = 23 − (2×4 + 1×1) − taxa 0.
  await expect(kpi(page, 'LUCRO BRUTO ESTIMADO')).toContainText('R$ 14,00');

  // "Limpar filtros" volta para todas as origens; a venda da Beta (formato antigo, só eventoId) entra.
  await page.getByRole('button', { name: 'Limpar filtros' }).first().click();
  await expect(filtroDeOrigem(page)).toHaveValue('ALL');
  await expect(page.getByText('2 pedidos', { exact: true })).toBeVisible();
  await expect(kpi(page, 'FATURAMENTO TOTAL')).toContainText('R$ 43,00');
  // Lucro da Beta: 20 − 10 − taxa 0,40.
  await expect(kpi(page, 'LUCRO BRUTO ESTIMADO')).toContainText('R$ 23,60');

  // Sem data inicial, a venda de 120 dias atrás entra; a cancelada nunca aparece.
  await page.locator('input[type="date"]').first().fill('');
  await expect(page.getByText('3 pedidos', { exact: true })).toBeVisible();
});

test('cancelar estorna o estoque no depósito da venda e mantém o registro @VENHIS-12 @DADOS-01 @DADOS-02 @DADOS-08', async ({
  page,
  banco,
}) => {
  await abrirVendas(page);
  await page.getByTitle('Cancelar venda e estornar estoque').click();
  await expect(page.getByText('Cancelar Venda', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sim, cancelar e estornar' }).click();
  await expect(page.getByText('Venda cancelada e estoque estornado com sucesso!')).toBeVisible();
  await expect(page.getByText('Nenhuma venda encontrada com os filtros selecionados')).toBeVisible();

  const venda = await banco.documento('Vendas/v-hoje');
  expect(venda).toMatchObject({ excluido: true, cancelada: true, excluidoPor: 'usuario1@teste.local' });
  expect(venda.historicoLogs).toEqual(expect.arrayContaining([expect.objectContaining({ acao: 'CANCELAMENTO' })]));
  expect(await banco.documento(`Produtos/${D.bottonG.id}`)).toMatchObject({
    estoque: 12,
    estoquePorDeposito: { [D.depFeira]: 8, [D.depLoja]: 4 },
  });
  // Sem saldo no depósito da venda: parte do legado (0 + 1).
  expect(await banco.documento(`Produtos/${D.adesivo.id}`)).toMatchObject({
    estoque: 1,
    estoquePorDeposito: { [D.depFeira]: 1 },
  });
});

// F1-T06 (M1): invertido. Antes, os dois cancelamentos estornavam o estoque (10 → 14).
test('[M1 corrigido] cancelar a mesma venda em dois aparelhos estorna o estoque uma vez só @VENHIS-12', async ({
  page,
  banco,
  context,
}) => {
  await abrirVendas(page);
  // O segundo aparelho é outra aba do mesmo navegador: a sessão já está aberta.
  const outro = await context.newPage();
  await outro.goto('/');
  await irPara(outro, 'Vendas');
  await expect(kpi(outro, 'FATURAMENTO TOTAL')).toContainText('R$ 23,00');

  // O primeiro aparelho abre a confirmação; o segundo cancela antes; o primeiro confirma depois.
  await page.getByTitle('Cancelar venda e estornar estoque').click();
  await outro.getByTitle('Cancelar venda e estornar estoque').click();
  await outro.getByRole('button', { name: 'Sim, cancelar e estornar' }).click();
  await expect(outro.getByText('Venda cancelada e estoque estornado com sucesso!')).toBeVisible();
  await page.getByRole('button', { name: 'Sim, cancelar e estornar' }).click();
  await expect(page.getByText(/Esta venda já foi cancelada/)).toBeVisible();
  await expect(page.getByText('Venda cancelada e estoque estornado com sucesso!')).toHaveCount(0);

  // Vendeu 2 bottons e 1 adesivo: um estorno só (bottons 10 → 12).
  expect(await banco.documento(`Produtos/${D.bottonG.id}`)).toMatchObject({
    estoque: 12,
    estoquePorDeposito: { [D.depFeira]: 8, [D.depLoja]: 4 },
  });
  expect(await banco.documento(`Produtos/${D.adesivo.id}`)).toMatchObject({
    estoque: 1,
    estoquePorDeposito: { [D.depFeira]: 1 },
  });
  const logs = (await banco.documento('Vendas/v-hoje')).historicoLogs as { acao: string }[];
  expect(logs.filter((l) => l.acao === 'CANCELAMENTO')).toHaveLength(1);
});

// F1-T06 (M1): o commit da transação fica preso na rede até o teste liberar, para ver o botão travado.
test('[M1 corrigido] o botão "Cancelar" fica travado enquanto o cancelamento roda @VENHIS-12', async ({
  page,
  banco,
}) => {
  await abrirVendas(page);
  let liberar = () => {};
  const commitLiberado = new Promise<void>((r) => (liberar = r));
  await page.route('**/documents:commit*', async (route) => {
    await commitLiberado;
    await route.continue();
  });
  const botao = page.getByTitle('Cancelar venda e estornar estoque');
  await botao.click();
  await page.getByRole('button', { name: 'Sim, cancelar e estornar' }).click();
  await expect(botao).toBeDisabled();
  liberar();
  await expect(page.getByText('Venda cancelada e estoque estornado com sucesso!')).toBeVisible();
  expect(await banco.documento(`Produtos/${D.bottonG.id}`)).toMatchObject({ estoque: 12 });
});

test('editar: adicionar produto e observação, com estoque recalculado no depósito original @VENEDI-01 @VENEDI-04 @VENEDI-06 @VENEDI-12 @VENEDI-13 @VENEDI-14', async ({
  page,
  banco,
}) => {
  await abrirVendas(page);
  await page.getByTitle('Editar venda').click();
  await expect(page.getByRole('heading', { name: 'Editar Venda' })).toBeVisible();
  await page.getByPlaceholder('Ex: cliente pagou uma parte em dinheiro, brinde aplicado, etc.').fill('  brinde  ');
  await page.getByRole('button', { name: 'Adicionar Produto' }).click();
  await page.getByPlaceholder('Buscar produto do catálogo por nome...').fill('solto');
  await page.getByRole('button', { name: new RegExp(D.ima.nome) }).click();
  await page.getByRole('button', { name: 'Salvar Alterações' }).click();
  await expect(page.getByText('Venda atualizada com sucesso! O estoque foi recalculado.')).toBeVisible();

  const venda = await banco.documento('Vendas/v-hoje');
  expect(venda).toMatchObject({
    observacoes: 'brinde',
    subtotal: 31,
    valorTotal: 31,
    valorLiquido: 31,
    origemId: D.origemAlpha.id,
    origemNome: D.origemAlpha.nome,
  });
  expect(venda.itens).toEqual(
    expect.arrayContaining([expect.objectContaining({ produtoId: D.ima.id, quantidade: 1, precoUnitario: 8 })]),
  );
  expect(venda.historicoLogs).toEqual(expect.arrayContaining([expect.objectContaining({ acao: 'EDICAO' })]));
  expect(await banco.documento(`Produtos/${D.ima.id}`)).toMatchObject({ estoque: 4 });
});

// F3-T04 (M2): antes, a edição aceitava a venda já cancelada em outro aparelho e mexia no estoque de novo.
test('[M2 corrigido] salvar a edição de uma venda cancelada em outro aparelho é recusado @VENEDI-13 @VENEDI-14', async ({
  page,
  banco,
  context,
}) => {
  await abrirVendas(page);
  await page.getByTitle('Editar venda').click();
  await expect(page.getByRole('heading', { name: 'Editar Venda' })).toBeVisible();

  const outro = await context.newPage();
  await outro.goto('/');
  await irPara(outro, 'Vendas');
  await outro.getByTitle('Cancelar venda e estornar estoque').click();
  await outro.getByRole('button', { name: 'Sim, cancelar e estornar' }).click();
  await expect(outro.getByText('Venda cancelada e estoque estornado com sucesso!')).toBeVisible();
  const depoisDoCancelamento = await banco.documento(`Produtos/${D.bottonG.id}`);

  await page.getByPlaceholder('Ex: cliente pagou uma parte em dinheiro, brinde aplicado, etc.').fill('depois');
  await page.getByRole('button', { name: 'Salvar Alterações' }).click();
  await expect(page.getByText(/Esta venda foi cancelada .* e não pode mais ser editada/)).toBeVisible();
  const venda = await banco.documento('Vendas/v-hoje');
  expect(venda).toMatchObject({ cancelada: true });
  expect(venda.observacoes).not.toBe('depois');
  expect(await banco.documento(`Produtos/${D.bottonG.id}`)).toEqual(depoisDoCancelamento);
});

// F1-T04 (A8): invertido. Antes, Enter na busca salvava a venda e mexia no estoque.
test('[A8 corrigido] Enter na edição não salva a venda; só o botão salva @VENEDI-06', async ({ page, banco }) => {
  await abrirVendas(page);
  await page.getByTitle('Editar venda').click();
  await page.getByRole('button', { name: 'Adicionar Produto' }).click();
  await page.getByPlaceholder('Buscar produto do catálogo por nome...').fill('Lua');
  await page.keyboard.press('Enter');
  await page.getByPlaceholder('Ex: cliente pagou uma parte em dinheiro, brinde aplicado, etc.').fill('conferido');
  await page.keyboard.press('Enter');
  // O salvamento antigo aparecia em menos de 1 s.
  await page.waitForTimeout(1500);
  await expect(page.getByRole('heading', { name: 'Editar Venda' })).toBeVisible();
  await expect(page.getByText('Venda atualizada com sucesso! O estoque foi recalculado.')).toHaveCount(0);
  expect((await banco.documento('Vendas/v-hoje')).historicoLogs ?? []).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ acao: 'EDICAO' })]),
  );
  await page.getByRole('button', { name: 'Salvar Alterações' }).click();
  await expect(page.getByText('Venda atualizada com sucesso! O estoque foi recalculado.')).toBeVisible();
  expect(await banco.documento('Vendas/v-hoje')).toMatchObject({ observacoes: 'conferido' });
});
