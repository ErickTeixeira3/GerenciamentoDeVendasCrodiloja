// O limite do plano nas telas de cadastro (F14-T03.d; D-59, D-87, plano §4.6): o "N de M" acima do botão, o botão
// desligado quando o plano está cheio ou sem conexão, e a foto que volta conta de novo no limite.
import type { Page } from '@playwright/test';
import { D } from './suporte/dados';
import { type Banco, EMPRESA, entrar, expect, irPara, test } from './suporte/app';

// PNG de 1x1 pixel: o formulário converte para WebP no aparelho (D-82).
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

const usoAtual = async (banco: Banco, recurso: string) => (await banco.documento(`${EMPRESA}/Uso/atual`))[recurso];

async function abrirProdutos(page: Page) {
  await entrar(page);
  await irPara(page, 'Produtos');
  await expect(page.getByRole('button', { name: 'Produtos (6)' })).toBeVisible();
}

async function editarProduto(page: Page, nome: string) {
  await page.getByPlaceholder('Pesquisar por nome do produto...').fill(nome);
  await page.getByTitle('Editar produto').click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

async function anexarFoto(page: Page) {
  await page
    .getByRole('dialog')
    .locator('input[type="file"]')
    .setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Remover', exact: true })).toBeVisible();
}

async function atualizar(page: Page) {
  await page.getByRole('button', { name: 'Atualizar Produto' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('sem limite (plano interno), o formulário não muda @SHELL-41', async ({ page }) => {
  await abrirProdutos(page);
  await page.getByRole('button', { name: 'Novo Produto' }).click();
  await expect(page.getByPlaceholder('Ex: Chaveiro Capivara Acrílico')).toBeVisible();
  await expect(page.getByText(/do plano/)).toBeHidden();
  await expect(page.getByRole('button', { name: 'Cadastrar Produto' })).toBeEnabled();
});

test.describe('produtos com limite no plano', () => {
  test.use({ dados: { limites: { produtos: 7 } } });

  test('o "N de M" acima do botão; cheio, o botão desliga @SHELL-41', async ({ page, banco }) => {
    await abrirProdutos(page);
    await page.getByRole('button', { name: 'Novo Produto' }).click();
    await expect(page.getByText('6 de 7 produtos do plano')).toBeVisible();
    await page.getByPlaceholder('Ex: Chaveiro Capivara Acrílico').fill('Caneca Nova');
    await page.getByPlaceholder('R$ 0,00').first().pressSequentially('1990');
    await page.getByRole('button', { name: 'Cadastrar Produto' }).click();
    await expect(page.getByRole('button', { name: 'Produtos (7)' })).toBeVisible();
    await expect.poll(() => usoAtual(banco, 'produtos')).toBe(7);

    await page.getByRole('button', { name: 'Novo Produto' }).click();
    await expect(page.getByText('Limite do plano atingido: 7 de 7 produtos')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cadastrar Produto' })).toBeDisabled();
  });
});

test.describe('depósitos com limite no plano', () => {
  test.use({ dados: { limites: { depositos: 5 } } });

  test('sem conexão, o cadastro que conta no limite espera a rede @SHELL-41', async ({ page, context, banco }) => {
    await abrirProdutos(page);
    await page.getByRole('button', { name: 'Estoque', exact: true }).click();
    await page.getByRole('button', { name: /Gerenciar Depósitos/ }).click();
    await expect(page.getByText('2 de 5 depósitos do plano')).toBeVisible();
    await page.getByPlaceholder('Ex: Depósito Shinobi Spirit, CD São Paulo...').fill('Depósito Novo');

    await context.setOffline(true);
    await expect(
      page.getByRole('alert').filter({ hasText: 'Sem conexão: este cadastro conta no limite' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cadastrar Depósito' })).toBeDisabled();

    await context.setOffline(false);
    await expect(page.getByRole('button', { name: 'Cadastrar Depósito' })).toBeEnabled();
    await page.getByRole('button', { name: 'Cadastrar Depósito' }).click();
    await expect(page.getByText('Depósito "Depósito Novo" criado com sucesso!')).toBeVisible();
    await expect.poll(() => usoAtual(banco, 'depositos')).toBe(3);
  });
});

test.describe('fotos com limite no plano', () => {
  test.use({ dados: { limites: { fotos: 1 } } });

  test('a foto removida libera o limite, e reanexá-la conta de novo (D-87) @SHELL-41', async ({ page, banco }) => {
    await abrirProdutos(page);

    // Sem foto no formulário, a foto não conta: o "N de M" aparece só depois de anexar.
    await editarProduto(page, D.chaveiro.nome);
    await expect(page.getByText(/fotos do plano/)).toBeHidden();
    await anexarFoto(page);
    await expect(page.getByText('0 de 1 fotos do plano')).toBeVisible();
    await atualizar(page);
    await expect.poll(() => usoAtual(banco, 'fotos')).toBe(1);

    await editarProduto(page, D.chaveiro.nome);
    await page.getByRole('dialog').getByRole('button', { name: 'Remover', exact: true }).click();
    await atualizar(page);
    await expect.poll(() => usoAtual(banco, 'fotos')).toBe(0);

    await editarProduto(page, D.ima.nome);
    await anexarFoto(page);
    await atualizar(page);
    await expect.poll(() => usoAtual(banco, 'fotos')).toBe(1);

    // A foto excluída do chaveiro voltaria pela restauração, que consome de novo (D-87): o plano está cheio.
    await editarProduto(page, D.chaveiro.nome);
    await anexarFoto(page);
    await expect(page.getByText('Limite do plano atingido: 1 de 1 fotos')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Atualizar Produto' })).toBeDisabled();
    expect(await banco.documento(`${EMPRESA}/FotosProdutos/${D.chaveiro.id}`)).toMatchObject({ excluido: true });
  });
});
