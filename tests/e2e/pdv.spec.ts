// Caracterização do PDV (F0-T12): catálogo, carrinho, preço, descontos e o documento gravado no checkout.
// Os valores esperados saem das fórmulas do diagnóstico §9.4 aplicadas aos dados de `suporte/dados.ts`.
import type { Page } from '@playwright/test';
import { SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { CONTA, D } from './suporte/dados';
import { abrirPdv, type Banco, chaveDaSessao, expect, irPara, reais, seletorDeOrigem, test } from './suporte/app';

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
  const novas = async () => (await banco.colecao('Vendas')).filter((v) => !v.id.startsWith('v-'));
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
    // F1-T07 (M5): invertido. Antes, o rótulo lia o formato antigo e mostrava "PIX (R$ undefined)".
    await expect(carrinho(page).getByText('PIX (10%):')).toBeVisible();
    await expect(carrinho(page).getByText(reais(20.7), { exact: true })).toBeVisible();

    const venda = await finalizar(page, banco);
    await expect(page.getByText('PIX (3 itens)')).toBeVisible();
    expect(venda).toMatchObject({
      eventoId: D.origemAlpha.id,
      origemId: D.origemAlpha.id,
      origemNome: D.origemAlpha.nome,
      depositoId: D.depFeira,
      depositoNome: 'Feira',
      regraPrecoId: null,
      comissao: 0,
      taxaPagamento: 0,
      taxaPagamentoConfig: null,
      subtotal: 23,
      desconto: 2.3,
      valorTotal: 20.7,
      valorLiquido: 20.7,
      formaPagamento: 'pix',
      observacoes: '',
      excluido: false,
      criadoPor: 'usuario1@teste.local',
      auditoriaDesconto: {
        valorTotalDesconto: 2.3,
        natureza: 'FORMA_PAGAMENTO',
        foiEditadoManualmente: false,
        valorCalculadoAutomatico: 2.3,
        inputInformado: { tipo: 'val', valor: 2.3 },
        promocoesAplicadas: [],
        descontoFormaPagamento: { forma: 'pix', tipo: 'pct', valorConfigurado: 10, descontoCalculado: 2.3 },
        descontoRegraOrigem: null,
      },
    });
    expect(venda.itens).toEqual([
      expect.objectContaining({
        produtoId: D.bottonG.id,
        quantidade: 2,
        precoUnitario: 10,
        precoOriginal: 10,
        origemPreco: 'TABELA_PADRAO',
        subtotal: 20,
        precoCusto: 4,
        categoriaId: D.catBottons.id,
        colecaoId: D.colAurora.id,
      }),
      expect.objectContaining({ produtoId: D.adesivo.id, quantidade: 1, subtotal: 3, colecaoId: D.colBrisa.id }),
    ]);
    expect(venda.historicoLogs).toEqual([expect.objectContaining({ acao: 'CRIACAO' })]);

    // Estoque: baixa no legado e no depósito; sem saldo no depósito, parte do legado (estoque negativo é aceito).
    const bottonG = await banco.documento(`Produtos/${D.bottonG.id}`);
    expect(bottonG).toMatchObject({ estoque: 8, estoquePorDeposito: { [D.depFeira]: 4, [D.depLoja]: 4 } });
    const adesivo = await banco.documento(`Produtos/${D.adesivo.id}`);
    expect(adesivo).toMatchObject({ estoque: -1, estoquePorDeposito: { [D.depFeira]: -1 } });

    // Mantém a forma de pagamento; o carrinho volta vazio.
    await page.getByRole('button', { name: 'Nova Venda (Próximo Cliente)' }).click();
    await expect(carrinho(page).getByText('Carrinho vazio')).toBeVisible();
  });

  test('regra da origem, promoção por lote e desconto do dinheiro (formato antigo) se acumulam @PDVVEN-09 @PDVVEN-10 @PDVVEN-11 @PDVVEN-12 @PDVVEN-20 @PDVVEN-23 @PDVVEN-24', async ({
    page,
    banco,
  }) => {
    await abrirPdv(page);
    await seletorDeOrigem(page).selectOption(D.origemBeta.id);
    await adicionar(page, D.bottonG.nome, 2); // 8 pela regra do produto
    await adicionar(page, D.bottonP.nome); // 5, tabela
    await pagarCom(page, 'Dinheiro');
    await expect(carrinho(page).getByText(`${D.promoBottons.nome}:`)).toBeVisible();
    await expect(carrinho(page).getByText('DINHEIRO (R$ 2):')).toBeVisible();

    const venda = await finalizar(page, banco);
    expect(venda).toMatchObject({
      origemId: D.origemBeta.id,
      depositoId: D.depLoja, // origem sem depósito: usa o padrão
      depositoNome: 'Loja',
      regraPrecoId: D.regraBeta,
      subtotal: 21,
      desconto: 7,
      valorTotal: 14,
      comissao: 0.7, // 5% do total
      formaPagamento: 'dinheiro',
      auditoriaDesconto: {
        natureza: 'COMBINADO',
        valorCalculadoAutomatico: 7,
        promocoesAplicadas: [{ id: D.promoBottons.id, nome: D.promoBottons.nome, desconto: 5, qtdItens: 3 }],
        descontoFormaPagamento: { forma: 'dinheiro', tipo: 'val', valorConfigurado: 2, descontoCalculado: 2 },
      },
    });
    expect(venda.itens).toEqual([
      expect.objectContaining({
        produtoId: D.bottonG.id,
        precoUnitario: 8,
        precoOriginal: 10,
        origemPreco: 'REGRA_ORIGEM_PRODUTO',
        regraPrecoId: D.regraBeta,
        regraPrecoNome: D.origemBeta.nome,
      }),
      expect.objectContaining({ produtoId: D.bottonP.id, precoUnitario: 5, origemPreco: 'TABELA_PADRAO' }),
    ]);
    // A origem não tem depósito: a venda baixa do padrão (Loja), que o Botton Pequeno não tinha.
    expect(await banco.documento(`Produtos/${D.bottonP.id}`)).toMatchObject({
      estoque: 2,
      estoquePorDeposito: { [D.depLoja]: 2 },
    });
  });

  test('desconto padrão da regra: botão "Aplicar" e natureza REGRA_ORIGEM @PDVVEN-15 @PDVVEN-17 @PDVVEN-23', async ({
    page,
    banco,
  }) => {
    await abrirPdv(page);
    await seletorDeOrigem(page).selectOption(D.origemBeta.id);
    await adicionar(page, D.chaveiro.nome); // 20 pela regra da categoria
    await pagarCom(page, 'Crédito'); // os botões de pagamento só aparecem com itens no carrinho
    await carrinho(page).getByRole('button', { name: '⚡ Aplicar 10%' }).click();
    await expect(page.getByText('Desconto padrão da regra aplicado!')).toBeVisible();

    const venda = await finalizar(page, banco);
    expect(venda).toMatchObject({
      subtotal: 20,
      desconto: 2,
      valorTotal: 18,
      comissao: 0.9,
      formaPagamento: 'credito',
      auditoriaDesconto: {
        natureza: 'REGRA_ORIGEM',
        foiEditadoManualmente: true,
        inputInformado: { tipo: 'pct', valor: 10 },
        descontoRegraOrigem: { regraId: D.regraBeta, origemNome: D.origemBeta.nome, tipo: 'pct', valorConfigurado: 10 },
      },
    });
    expect(venda.itens).toEqual([
      expect.objectContaining({ origemPreco: 'REGRA_ORIGEM_CATEGORIA', precoOriginal: 25 }),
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
      subtotal: 25,
      desconto: 5,
      valorTotal: 20,
      taxaPagamento: 0.4,
      taxaPagamentoConfig: { tipo: 'pct', valor: 2 },
      valorLiquido: 19.6,
      auditoriaDesconto: { natureza: 'MANUAL', foiEditadoManualmente: true, descontoFormaPagamento: null },
    });
  });

  test('o desconto manual é sobrescrito quando o automático aumenta [DECIDIR M6] @PDVVEN-13 @PDVVEN-14', async ({
    page,
  }) => {
    await abrirPdv(page);
    const desconto = carrinho(page).getByPlaceholder('0,00');
    await adicionar(page, D.adesivo.nome); // pix 10%: automático 0,30
    await expect(desconto).toHaveValue('0.3');
    await desconto.fill('1');
    await expect(carrinho(page).getByRole('button', { name: '⚡ Auto (R$ 0,30)' })).toBeVisible();
    await adicionar(page, D.adesivo.nome); // automático sobe para 0,60 e apaga o manual
    await expect(desconto).toHaveValue('0.6');
  });
});

// F3-T07: a versão do build vai na venda e na entrada do histórico (campo novo, sem efeito na tela).
test('a venda grava a versão do app que a registrou @PDVVEN-25', async ({ page, banco }) => {
  await abrirPdv(page);
  await adicionar(page, D.chaveiro.nome);
  const venda = await finalizar(page, banco);
  const versao = /^\d+\.\d+\.\d+\+[0-9a-f]{7,}(\.mod)?$/;
  expect(venda['appVersao']).toMatch(versao);
  expect((venda['historicoLogs'] as Record<string, unknown>[])[0]?.['appVersao']).toBe(venda['appVersao']);
});

test.describe('sem rede', () => {
  test('[A6 corrigido] a venda é registrada no aparelho e chega ao banco quando a rede volta @PDVVEN-22 @PDVVEN-26', async ({
    page,
    context,
    banco,
  }) => {
    await abrirPdv(page);
    await adicionar(page, D.chaveiro.nome);
    // F3-T04 (A6): antes, sem rede, o botão ficava em "Gravando..." até a rede voltar, e recarregar perdia a venda.
    await context.setOffline(true);
    await carrinho(page).getByTitle('Finalizar Venda').click();
    await expect(page.getByText('Venda Registrada!')).toBeVisible();
    const novas = async () => (await banco.colecao('Vendas')).filter((v) => !v.id.startsWith('v-'));
    expect(await novas()).toHaveLength(0);
    await context.setOffline(false);
    await expect.poll(async () => (await novas()).length, { timeout: 20_000 }).toBe(1);
    const produto = (await banco.colecao('Produtos')).find((p) => p.id === D.chaveiro.id);
    expect(produto).toMatchObject({ estoque: -2 });
  });

  // F4-T06.b (plano §4.6, passo 5): sair apagaria a venda pendente junto com o cache do aparelho, quando entrasse outra
  // conta. Sem rede, a saída é recusada com um aviso; com a rede de volta, a venda sobe e a saída acontece. A conta
  // seguinte começa sem as chaves da anterior.
  test('[F4-T06] sair espera os envios pendentes; outra conta começa sem os dados da anterior @SHELL-31 @PDVVEN-22', async ({
    page,
    context,
    banco,
  }) => {
    await abrirPdv(page);
    await adicionar(page, D.chaveiro.nome);
    await context.setOffline(true);
    await carrinho(page).getByTitle('Finalizar Venda').click();
    await expect(page.getByText('Venda Registrada!')).toBeVisible();
    await page.getByRole('button', { name: /Nova Venda/ }).click();
    const sair = async () => {
      await page.getByTitle(`Sair (${CONTA.email})`).click();
      await page.getByRole('button', { name: 'Sim, sair' }).click();
    };
    await sair();
    await expect(page.getByText(/Há vendas ou alterações ainda não enviadas/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Vendas', exact: true })).toBeVisible();
    const novas = async () => (await banco.colecao('Vendas')).filter((v) => !v.id.startsWith('v-'));
    expect(await novas()).toHaveLength(0);

    await context.setOffline(false);
    await expect.poll(async () => (await novas()).length, { timeout: 20_000 }).toBe(1);
    await sair();
    await expect(page.getByPlaceholder('seu.email@exemplo.com')).toBeVisible();
    expect(
      await page.evaluate((chave) => localStorage.getItem(chave), chaveDaSessao('origens', 'atual')),
    ).not.toBeNull();

    const titular = { uid: 'Lul5uQB8UNNxoDjoSF8DfjFKvUE3', email: 'usuario2@teste.local' };
    await banco.emulador.criarConta(titular, SENHA_DO_EMULADOR);
    await page.getByPlaceholder('seu.email@exemplo.com').fill(titular.email);
    await page.locator('input[type="password"]').fill(SENHA_DO_EMULADOR);
    await page.getByRole('button', { name: /Entrar no Sistema/ }).click();
    await expect(page.getByTitle('Botton Grande Azul', { exact: true })).toBeVisible();
    const chaves = await page.evaluate(() => Object.keys(localStorage));
    expect(chaves.filter((c) => c.split(':')[1] === CONTA.uid)).toEqual([]);
    expect(chaves.some((c) => c.split(':')[1] === titular.uid)).toBe(true);
    expect(await novas()).toHaveLength(1);
  });
});
