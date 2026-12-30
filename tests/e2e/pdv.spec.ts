// Caracterização do PDV (F0-T12): catálogo, carrinho, preço, descontos e o documento gravado no checkout.
// Os valores esperados saem das fórmulas do diagnóstico §9.4 aplicadas aos dados de `suporte/dados.ts`.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { CONTA, D } from './suporte/dados';
import { EMPRESA, LOJA, abrirPdv, type Banco, expect, irPara, reais, seletorDeOrigem, test } from './suporte/app';

// O painel do carrinho (desde a F5-T03.b2, um `<aside>` com nome, no lugar da classe `.desktop-cart-panel`).
const carrinho = (page: Page) => page.getByRole('complementary', { name: 'Venda Atual' });
const adicionar = async (page: Page, nome: string, vezes = 1) => {
  for (let i = 0; i < vezes; i += 1) await page.getByTitle(nome, { exact: true }).click();
};
const pagarCom = (page: Page, forma: 'Pix' | 'Dinheiro' | 'Débito' | 'Crédito') =>
  carrinho(page)
    .getByRole('button', { name: new RegExp(`^${forma}`) })
    .click();

/**
 * Finaliza e devolve a venda nova gravada no emulador. Desde a F3-T04 (A6), a tela confirma a venda assim que ela é
 * gravada no aparelho; o envio ao banco vem logo depois, por isso a leitura espera a venda chegar.
 */
async function finalizar(page: Page, banco: Banco) {
  await carrinho(page).getByTitle('Finalizar Venda').click();
  await expect(page.getByText('Venda Registrada!')).toBeVisible();
  const novas = async () => (await banco.colecao(`${LOJA}/Vendas`)).filter((v) => !v.id.startsWith('v-'));
  await expect.poll(async () => (await novas()).length).toBe(1);
  return (await novas())[0] as Record<string, unknown>;
}

test.describe('catálogo', () => {
  test('mostra só ativos, agrupados por categoria em A-Z, com "Outros" no fim @PDVCAT-01 @PDVCAT-06 @PDVCAT-07 @DADOS-04', async ({
    page,
  }) => {
    await abrirPdv(page);
    await expect(page.getByTitle(D.inativo.nome, { exact: true })).toHaveCount(0);
    // "Chaveiros" só tem `Nome` no banco (legado) e aparece normalizada.
    for (const grupo of ['Adesivos:', 'Bottons:', 'Chaveiros:', 'Outros:'])
      await expect(page.getByText(grupo, { exact: true })).toBeVisible();
    await expect(page.getByTitle(D.ima.nome, { exact: true })).toBeVisible();
  });

  test('busca por nome e filtro por categoria @PDVCAT-02 @PDVCAT-03 @PDVCAT-09', async ({ page }) => {
    await abrirPdv(page);
    await page.getByPlaceholder('Buscar por nome do produto...').fill('  LUA ');
    await expect(page.getByTitle(D.chaveiro.nome, { exact: true })).toBeVisible();
    await expect(page.getByTitle(D.bottonG.nome, { exact: true })).toHaveCount(0);
    // Não ignora acentos.
    await page.getByPlaceholder('Buscar por nome do produto...').fill('ima');
    await expect(page.getByText('Nenhum produto encontrado para o filtro selecionado.')).toBeVisible();
  });
});

test.describe('carrinho', () => {
  // F4-T01.d (D-24, M7 no carrinho): antes, trocar de aba ou recarregar perdia o carrinho.
  test('o carrinho sobrevive à troca de aba e ao recarregamento @PDVVEN-01 @SHELL-10', async ({ page }) => {
    await abrirPdv(page);
    await adicionar(page, D.chaveiro.nome, 2);
    await pagarCom(page, 'Crédito');
    await expect(carrinho(page).getByText(reais(50), { exact: true }).first()).toBeVisible();
    await irPara(page, 'Vendas');
    await irPara(page, 'PDV');
    await expect(carrinho(page).getByText(`${reais(25)} cada`)).toBeVisible();
    await page.reload();
    await expect(carrinho(page).getByText(`${reais(25)} cada`)).toBeVisible();
    await expect(carrinho(page).getByText(reais(50), { exact: true }).first()).toBeVisible();
    await carrinho(page).getByRole('button', { name: 'Limpar' }).click();
    await page.reload();
    await expect(carrinho(page).getByText('Carrinho vazio')).toBeVisible();
  });

  test('soma, diminui, remove e limpa sem confirmação @PDVVEN-01 @PDVVEN-03 @PDVVEN-05 @PDVVEN-06 @PDVVEN-08 @PDVCAT-11', async ({
    page,
  }) => {
    await abrirPdv(page);
    await expect(carrinho(page).getByText('Carrinho vazio')).toBeVisible();
    await adicionar(page, D.chaveiro.nome, 2);
    await expect(carrinho(page).getByText(`${reais(25)} cada`)).toBeVisible();
    await expect(carrinho(page).getByText(reais(50), { exact: true }).first()).toBeVisible();
    await page.getByTitle('Remover 1 unidade do carrinho').click();
    await expect(carrinho(page).getByText(reais(25), { exact: true }).first()).toBeVisible();
    await page.getByTitle('Remover 1 unidade do carrinho').click();
    await expect(carrinho(page).getByText('Carrinho vazio')).toBeVisible();
    await adicionar(page, D.ima.nome);
    await carrinho(page).getByRole('button', { name: 'Limpar' }).click();
    await expect(carrinho(page).getByText('Carrinho vazio')).toBeVisible();
  });

  test('trocar a origem recalcula o preço do carrinho pela regra @PDVVEN-04 @PDVVEN-09 @PDVVEN-10 @SHELL-16', async ({
    page,
  }) => {
    await abrirPdv(page);
    await adicionar(page, D.chaveiro.nome);
    await expect(carrinho(page).getByText(`${reais(25)} cada`)).toBeVisible();
    await seletorDeOrigem(page).selectOption(D.origemBeta.id);
    await expect(carrinho(page).getByText(`${reais(20)} cada`)).toBeVisible();
  });
});

test.describe('checkout', () => {
  test('pix com desconto da forma de pagamento (formato novo) e baixa no depósito da origem @PDVVEN-12 @PDVVEN-13 @PDVVEN-19 @PDVVEN-23 @PDVVEN-24 @PDVVEN-25 @PDVVEN-26 @PDVVEN-27 @DADOS-03 [M5 corrigido]', async ({
    page,
    banco,
  }) => {
    await abrirPdv(page);
    await adicionar(page, D.bottonG.nome, 2);
    await adicionar(page, D.adesivo.nome);
    await expect(carrinho(page).getByText('Pix (10%)')).toBeVisible();
    await expect(carrinho(page).getByText(reais(20.7), { exact: true })).toBeVisible();

    const venda = await finalizar(page, banco);
    await expect(page.getByText('PIX (3 itens)')).toBeVisible();
    expect(venda).toMatchObject({
      status: 'ativa',
      versaoMotor: 'checkout@2',
      canal: 'pdv',
      origemId: D.origemAlpha.id,
      origemNome: D.origemAlpha.nome,
      depositoId: D.depFeira,
      depositoNome: 'Feira',
      contextoPreco: {
        regra: null,
        promocoes: [{ id: D.promoBottons.id, versao: 1 }],
        pagamentos: { versao: 1 },
      },
      comissaoCentavos: 0,
      taxaCentavos: 0,
      subtotalCentavos: 2300,
      descontoCentavos: 230,
      totalCentavos: 2070,
      liquidoCentavos: 2070,
      pagamentos: [{ forma: 'pix', valorCentavos: 2070, parcelas: 1, transacao: null }],
      observacoes: '',
      excluido: false,
      vendedorUid: CONTA.uid,
      ajustes: [
        expect.objectContaining({
          tipo: 'FORMA_PAGAMENTO',
          refId: 'pix',
          valorCentavos: 230,
          automatico: true,
        }),
      ],
    });
    expect(venda.itens).toEqual([
      expect.objectContaining({
        produtoId: D.bottonG.id,
        quantidade: 2,
        precoUnitarioCentavos: 1000,
        precoTabelaCentavos: 1000,
        origemPreco: 'TABELA',
        subtotalCentavos: 2000,
        categoriaId: D.catBottons.id,
        colecaoId: D.colAurora.id,
      }),
      expect.objectContaining({
        produtoId: D.adesivo.id,
        quantidade: 1,
        subtotalCentavos: 300,
        colecaoId: D.colBrisa.id,
      }),
    ]);
    expect(await banco.documento(`${EMPRESA}/Auditoria/Venda-${String(venda.id)}-1`)).toMatchObject({
      evento: 'VendaRegistrada',
      acao: 'registrar',
    });

    // Estoque v2: baixa em `Estoques/{depositoId}`; sem saldo no depósito, fica negativo no depósito da venda.
    const estFeira = await banco.documento(`${EMPRESA}/Estoques/${D.depFeira}`);
    expect(estFeira.porVariante).toMatchObject({ [D.bottonG.id]: 4, [D.adesivo.id]: -1 });
    const estLoja = await banco.documento(`${EMPRESA}/Estoques/${D.depLoja}`);
    expect(estLoja.porVariante).toMatchObject({ [D.bottonG.id]: 4 });

    // Mantém a forma de pagamento; o carrinho volta vazio.
    await page.getByRole('button', { name: 'Nova Venda (Próximo Cliente)' }).click();
    await expect(carrinho(page).getByText('Carrinho vazio')).toBeVisible();
  });

  test('regra da origem, promoção por lote e desconto do dinheiro em cascata (D-10, D-31) @PDVVEN-09 @PDVVEN-10 @PDVVEN-11 @PDVVEN-12 @PDVVEN-20 @PDVVEN-23 @PDVVEN-24', async ({
    page,
    banco,
  }) => {
    await abrirPdv(page);
    await seletorDeOrigem(page).selectOption(D.origemBeta.id);
    await adicionar(page, D.bottonG.nome, 2); // 8 pela regra do produto
    await adicionar(page, D.bottonP.nome); // 5, tabela
    await pagarCom(page, 'Dinheiro');
    await expect(carrinho(page).getByText(D.promoBottons.nome)).toBeVisible();
    await expect(carrinho(page).getByText('Desconto da regra (10%)')).toBeVisible();
    await expect(carrinho(page).getByText('Dinheiro (R$ 2)')).toBeVisible();

    const venda = await finalizar(page, banco);
    // 2100 -> promo -500 (1600) -> regra 10% -160 (1440) -> dinheiro -200 (1240); comissão 5% de 1240 = 62
    expect(venda).toMatchObject({
      versaoMotor: 'checkout@2',
      origemId: D.origemBeta.id,
      depositoId: D.depLoja, // origem sem depósito: usa o padrão
      depositoNome: 'Loja',
      contextoPreco: expect.objectContaining({ regra: { id: D.regraBeta, versao: 1 } }),
      subtotalCentavos: 2100,
      descontoCentavos: 860,
      totalCentavos: 1240,
      comissaoCentavos: 62, // 5% do total
      pagamentos: [expect.objectContaining({ forma: 'dinheiro', valorCentavos: 1240 })],
      ajustes: [
        expect.objectContaining({ tipo: 'PROMOCAO', refId: D.promoBottons.id, valorCentavos: 500, automatico: true }),
        expect.objectContaining({ tipo: 'DESCONTO_REGRA', refId: D.regraBeta, valorCentavos: 160, automatico: true }),
        expect.objectContaining({ tipo: 'FORMA_PAGAMENTO', refId: 'dinheiro', valorCentavos: 200, automatico: true }),
      ],
    });
    expect(venda.itens).toEqual([
      expect.objectContaining({
        produtoId: D.bottonG.id,
        precoUnitarioCentavos: 800,
        precoTabelaCentavos: 1000,
        origemPreco: 'REGRA_PRODUTO',
      }),
      expect.objectContaining({
        produtoId: D.bottonP.id,
        precoUnitarioCentavos: 500,
        origemPreco: 'TABELA',
      }),
    ]);
    expect((await banco.documento(`${EMPRESA}/Estoques/${D.depLoja}`)).porVariante).toMatchObject({
      [D.bottonP.id]: 2,
    });
  });

  test('desconto padrão da regra entra automaticamente e pode ser desligado e religado (D-10, D-12) @PDVVEN-15 @PDVVEN-17 @PDVVEN-23', async ({
    page,
    banco,
  }) => {
    await abrirPdv(page);
    await seletorDeOrigem(page).selectOption(D.origemBeta.id);
    await adicionar(page, D.chaveiro.nome); // 20 pela regra da categoria
    await pagarCom(page, 'Crédito');
    await expect(carrinho(page).getByRole('button', { name: /Aplicar/ })).toHaveCount(0);
    await expect(carrinho(page).getByText('Desconto da regra (10%)')).toBeVisible();
    await expect(carrinho(page).getByText(reais(18), { exact: true }).last()).toBeVisible();

    const interruptor = carrinho(page).getByRole('switch', { name: 'Desconto da regra (10%)' });
    await interruptor.click();
    await expect(carrinho(page).getByText(reais(20), { exact: true }).last()).toBeVisible();
    await interruptor.click();
    await expect(carrinho(page).getByText(reais(18), { exact: true }).last()).toBeVisible();

    const venda = await finalizar(page, banco);
    expect(venda).toMatchObject({
      versaoMotor: 'checkout@2',
      subtotalCentavos: 2000,
      descontoCentavos: 200,
      totalCentavos: 1800,
      comissaoCentavos: 90,
      pagamentos: [expect.objectContaining({ forma: 'credito', valorCentavos: 1800 })],
      ajustes: [
        expect.objectContaining({
          tipo: 'DESCONTO_REGRA',
          refId: D.regraBeta,
          config: { modo: 'percentual', bp: 1000 },
          valorCentavos: 200,
          automatico: true,
        }),
      ],
    });
    expect(venda.itens).toEqual([
      expect.objectContaining({ origemPreco: 'REGRA_CATEGORIA', precoTabelaCentavos: 2500 }),
    ]);
  });

  test('desconto manual e taxa do débito (só no checkout) @PDVVEN-16 @PDVVEN-17 @PDVVEN-20 @PDVVEN-23', async ({
    page,
    banco,
  }) => {
    await abrirPdv(page);
    await adicionar(page, D.chaveiro.nome);
    await pagarCom(page, 'Débito');
    await carrinho(page).getByPlaceholder('0,00').fill('5');
    await expect(carrinho(page).getByText(reais(20), { exact: true }).last()).toBeVisible();

    const venda = await finalizar(page, banco);
    expect(venda).toMatchObject({
      versaoMotor: 'checkout@2',
      subtotalCentavos: 2500,
      descontoCentavos: 500,
      totalCentavos: 2000,
      taxaCentavos: 40,
      liquidoCentavos: 1960,
      ajustes: [expect.objectContaining({ tipo: 'MANUAL', valorCentavos: 500, automatico: false })],
    });
  });

  test('[M6 corrigido] desconto manual soma aos automáticos e não é sobrescrito @PDVVEN-13 @PDVVEN-14', async ({
    page,
    banco,
  }) => {
    await abrirPdv(page);
    const desconto = carrinho(page).getByPlaceholder('0,00');
    await adicionar(page, D.adesivo.nome); // subtotal 3,00; pix 10% (-0,30) → total 2,70
    await expect(desconto).toHaveValue('');
    await desconto.fill('1'); // +1,00 manual → total 1,70
    await expect(carrinho(page).getByText(reais(1.7), { exact: true })).toBeVisible();
    await expect(carrinho(page).getByRole('button', { name: /⚡/ })).toHaveCount(0);

    await adicionar(page, D.adesivo.nome); // subtotal 6,00; pix 10% (-0,60), manual segue 1,00 → total 4,40
    await expect(desconto).toHaveValue('1');
    await expect(carrinho(page).getByText(reais(4.4), { exact: true })).toBeVisible();

    await carrinho(page).getByRole('button', { name: 'Desligar todos' }).click();
    await expect(carrinho(page).getByText(reais(5), { exact: true })).toBeVisible();
    await carrinho(page).getByRole('button', { name: 'Religar todos' }).click();
    await expect(carrinho(page).getByText(reais(4.4), { exact: true })).toBeVisible();

    const venda = await finalizar(page, banco);
    expect(venda).toMatchObject({
      versaoMotor: 'checkout@2',
      subtotalCentavos: 600,
      descontoCentavos: 160,
      totalCentavos: 440,
    });
  });
});

// F15-T05.b (AF-68): sem desconto nenhum, o celular deitado escondia também os interruptores que os religam.
test('[F15-T05] no celular deitado, os descontos automáticos desligados continuam na tela e religam @PDVVEN-14', async ({
  page,
}) => {
  await abrirPdv(page);
  await adicionar(page, D.adesivo.nome); // subtotal 3,00; pix 10% (-0,30)
  await page.setViewportSize({ width: 740, height: 360 });
  await carrinho(page).getByRole('button', { name: 'Desligar todos' }).click();
  await expect(carrinho(page).getByText(reais(3), { exact: true }).last()).toBeVisible();
  await carrinho(page).getByRole('button', { name: 'Religar todos' }).click();
  await expect(carrinho(page).getByText(reais(2.7), { exact: true })).toBeVisible();
});

// F3-T07: a versão do build vai na venda e na entrada do histórico (campo novo, sem efeito na tela).
test('a venda grava a versão do app que a registrou @PDVVEN-25', async ({ page, banco }) => {
  await abrirPdv(page);
  await adicionar(page, D.chaveiro.nome);
  const venda = await finalizar(page, banco);
  const versao = /^\d+\.\d+\.\d+\+[0-9a-f]{7,}(\.mod)?$/;
  expect(venda['appVersao']).toMatch(versao);
  const aud = await banco.documento(`${EMPRESA}/Auditoria/Venda-${String(venda.id)}-1`);
  expect(aud['appVersao']).toBe(venda['appVersao']);
});

// F11-T09 (AF-13, D-86): a versão gravada é a da release do package.json (R9 = 2.0.1), seguida do commit do build.
test('a venda e o histórico gravam a versão da release @PDVVEN-25', async ({ page, banco }) => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  expect(version).not.toBe('0.0.0');
  await abrirPdv(page);
  await adicionar(page, D.chaveiro.nome);
  const venda = await finalizar(page, banco);
  expect(String(venda['appVersao'])).toMatch(new RegExp(`^${version.replaceAll('.', '\\.')}\\+[0-9a-f]{7}`));
  const aud = await banco.documento(`${EMPRESA}/Auditoria/Venda-${String(venda.id)}-1`);
  expect(aud['appVersao']).toBe(venda['appVersao']);
});
