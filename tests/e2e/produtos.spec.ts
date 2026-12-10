// Caracterização de Produtos (F0-T12): catálogo, cadastro, estoque por depósito e categorias.
import type { Page } from '@playwright/test';
import { D } from './suporte/dados';
import { entrar, expect, irPara, lerDaSessao, test } from './suporte/app';

async function abrirProdutos(page: Page) {
  await entrar(page);
  await irPara(page, 'Produtos');
  await expect(page.getByRole('button', { name: 'Produtos (6)' })).toBeVisible();
}

test('abas com contagens que incluem inativos @PROD-01 @PROD-02 @PROD-03', async ({ page }) => {
  await abrirProdutos(page);
  await expect(page.getByText('Catálogo & Categorias')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Categorias (3)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Coleções (2)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Novo Produto' })).toBeVisible();
});

test('inativar sem confirmação, com aviso @PROD-13', async ({ page, banco }) => {
  await abrirProdutos(page);
  await page.getByPlaceholder('Pesquisar por nome do produto...').fill(D.chaveiro.nome);
  await page.getByTitle('Inativar produto').click();
  await expect(page.getByText(`"${D.chaveiro.nome}" inativado (não aparecerá no PDV).`)).toBeVisible();
  expect(await banco.documento(`Produtos/${D.chaveiro.id}`)).toMatchObject({ ativo: false });
});

test('cadastrar: validação, 1ª categoria e 1ª coleção pré-selecionadas [BUG M13] @PROD-15 @PROD-18 @PROD-19 @PROD-20 @DADOS-02', async ({
  page,
  banco,
}) => {
  await abrirProdutos(page);
  await page.getByRole('button', { name: 'Novo Produto' }).click();
  await page.getByPlaceholder('Ex: Chaveiro Capivara Acrílico').fill('Caneca Nova');
  // O preço é `required`: vazio, o navegador barra; com R$ 0,00 a validação do app avisa.
  await page.getByPlaceholder('R$ 0,00').first().pressSequentially('0');
  await page.getByRole('button', { name: 'Cadastrar Produto' }).click();
  await expect(page.getByText('Informe o nome do produto e um preço de venda válido!')).toBeVisible();
  await page.getByPlaceholder('R$ 0,00').first().fill('');
  await page.getByPlaceholder('R$ 0,00').first().pressSequentially('1990');
  await page.getByRole('button', { name: 'Cadastrar Produto' }).click();
  await expect(page.getByRole('button', { name: 'Produtos (7)' })).toBeVisible();

  // A tela atualiza antes de o emulador confirmar a gravação: a leitura espera o documento.
  await expect.poll(async () => (await banco.colecao('Produtos')).length).toBe(7);
  const novo = (await banco.colecao('Produtos')).find((p) => p.nome === 'Caneca Nova');
  expect(novo).toMatchObject({
    preco: 19.9,
    ativo: true,
    estoque: 0,
    categoria: D.catAdesivos.id, // 1ª em A-Z
    colecao: `REF:Colecoes/${D.colAurora.id}`, // gravada como referência
    criadoPor: 'usuario1@teste.local',
  });
  expect(novo?.historicoLogs).toEqual([expect.objectContaining({ acao: 'CRIACAO' })]);
});

test('estoque: ajuste de +1 só com um depósito escolhido, gravado no depósito @EST-01 @EST-07 @EST-08', async ({
  page,
  banco,
}) => {
  await abrirProdutos(page);
  await page.getByRole('button', { name: 'Estoque', exact: true }).click();
  await expect(page.getByTitle('Aumentar 1 unidade')).toHaveCount(0);
  await page.locator('select', { has: page.locator('option[value="all"]') }).selectOption(D.depFeira);
  // F4-T01.b: o depósito fica na chave da sessão, não mais em `crodiloja_selected_deposit`.
  expect(await lerDaSessao(page, 'estoque', 'depositoSelecionado')).toBe(D.depFeira);
  await page.getByPlaceholder('Buscar produto no estoque...').fill(D.bottonG.nome);
  await page.getByTitle('Aumentar 1 unidade').click();
  await expect
    .poll(async () => (await banco.documento(`Produtos/${D.bottonG.id}`)).estoquePorDeposito)
    .toMatchObject({ [D.depFeira]: 7, [D.depLoja]: 4 });
});

// F1-T05 (M9): invertido. Antes, o botão lançava "ReferenceError: setStockCategoryFilter is not defined".
test('[M9 corrigido] "Limpar filtros" do estado vazio do estoque limpa a busca e mostra os produtos @EST-06', async ({
  page,
}) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await abrirProdutos(page);
  await page.getByRole('button', { name: 'Estoque', exact: true }).click();
  const busca = page.getByPlaceholder('Buscar produto no estoque...');
  await busca.fill('nada-com-este-nome');
  await expect(page.getByText('Nenhum produto encontrado com os filtros selecionados')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).last().click();
  await expect(page.getByText('Nenhum produto encontrado com os filtros selecionados')).toHaveCount(0);
  await expect(busca).toHaveValue('');
  await expect(page.getByText(/Mostrando \d+ de \d+ produtos/)).toBeVisible();
  expect(erros).toEqual([]);
});

test('categorias: criar aceita nome duplicado @TAXDEP-01', async ({ page, banco }) => {
  await abrirProdutos(page);
  await page.getByRole('button', { name: 'Categorias (3)' }).click();
  await page.getByPlaceholder('Nome da nova categoria (ex: Chaveiros, Canecas...)').fill(D.catBottons.nome);
  await page.getByPlaceholder('Nome da nova categoria (ex: Chaveiros, Canecas...)').press('Enter');
  await expect(page.getByRole('button', { name: 'Categorias (4)' })).toBeVisible();
  await expect
    .poll(async () => (await banco.colecao('Categorias')).filter((c) => c.nome === D.catBottons.nome).length)
    .toBe(2);
});

// F3-T04e: "Tornar Padrão" grava todos os depósitos num lote só (antes, uma gravação por depósito).
test('depósitos: "Tornar Padrão" troca o padrão de todos de uma vez @TAXDEP-07', async ({ page, banco }) => {
  await abrirProdutos(page);
  await page.getByRole('button', { name: 'Estoque', exact: true }).click();
  await page.getByRole('button', { name: /Gerenciar Depósitos/ }).click();
  await page.getByRole('button', { name: 'Tornar Padrão' }).click();
  await expect(page.getByText('Depósito padrão alterado!')).toBeVisible();
  await expect
    .poll(async () => (await banco.colecao('Depositos')).map((d) => [d.nome, d.padrao]).sort())
    .toEqual([
      ['Feira', true],
      ['Loja', false],
    ]);
});

// F4-T01.b (M15): antes, um depósito salvo que não existia mais ficava escolhido, e os ajustes iam para uma chave fantasma.
test('[M15 corrigido] depósito salvo que não existe mais: volta a "todos", sem ajuste @EST-01 @EST-07', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('semeado')) {
      sessionStorage.setItem('semeado', '1');
      localStorage.setItem('crodiloja_selected_deposit', 'deposito-excluido');
    }
  });
  await abrirProdutos(page);
  await page.getByRole('button', { name: 'Estoque', exact: true }).click();
  await expect(page.locator('select', { has: page.locator('option[value="all"]') })).toHaveValue('all');
  await expect(page.getByTitle('Aumentar 1 unidade')).toHaveCount(0);
  expect(await lerDaSessao(page, 'estoque', 'depositoSelecionado')).toBe('all');
});
