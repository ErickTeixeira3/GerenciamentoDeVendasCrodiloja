// Uso só com o teclado em cada seção (F15-T03.d; AF-37, DoD-20): nenhum clique. Cada teste chega nos controles com o
// Tab, com o foco sempre visível, faz a tarefa principal da seção e confere para onde o foco volta.
import type { Page } from '@playwright/test';

import { SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { acionar, tabAte } from './suporte/acessibilidade';
import { entrar, expect, preencherLogin, test } from './suporte/app';
import { CONTA, D, doc, LOJA, metaSemente } from './suporte/dados';

const secao = (page: Page, nome: string) =>
  page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: nome, exact: true });
const botao = (page: Page, nome: string | RegExp) => page.getByRole('button', { name: nome });

// Cada controle é alcançado Tab por Tab, com o foco conferido em cada parada: mais lento que um clique.
test.setTimeout(90_000);

test('login e venda: do e-mail à "Nova Venda", só com o teclado @SHELL-43', async ({ page, banco }) => {
  await page.goto('/');
  await tabAte(page, page.getByPlaceholder('seu.email@exemplo.com'));
  await page.keyboard.type(CONTA.email);
  await tabAte(page, page.locator('input[type="password"]'));
  await page.keyboard.type(SENHA_DO_EMULADOR);
  await page.keyboard.press('Enter');
  await expect(page.getByTitle(D.bottonG.nome, { exact: true })).toBeVisible({ timeout: 15_000 });

  await acionar(page, botao(page, `Adicionar 1 unidade de "${D.bottonG.nome}"`));
  await page.keyboard.press('Enter');
  await acionar(page, botao(page, `Remover 1 unidade do carrinho: ${D.bottonG.nome}`));
  await acionar(page, page.getByTitle('Finalizar Venda'));
  const registrada = page.getByRole('dialog', { name: 'Venda Registrada!' });
  await expect(registrada.getByRole('button', { name: /Nova Venda/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(registrada).toHaveCount(0);
  const novas = async () => (await banco.colecao(`${LOJA}/Vendas`)).filter((v) => !v.id.startsWith('v-'));
  await expect.poll(async () => (await novas()).length).toBe(1);
  expect((await novas())[0]?.itens).toEqual([expect.objectContaining({ produtoId: D.bottonG.id, quantidade: 1 })]);
});

test('origens: abrir a janela pelo cabeçalho, trocar a origem e voltar ao mesmo botão @SHELL-43', async ({ page }) => {
  await entrar(page);
  const abrir = page.getByTitle('Adicionar nova origem');
  await acionar(page, abrir);
  const janela = page.getByRole('dialog', { name: 'Gerenciar Origens / Feiras' });
  await expect(janela).toBeVisible();
  await acionar(page, janela.getByRole('button', { name: D.origemBeta.nome, exact: true }));
  await expect(page.locator('span:text-is("Origem:") + select')).toHaveValue(D.origemBeta.id);
  await expect(janela).toHaveCount(0);
  await expect(abrir).toBeFocused();
});

test('vendas: abrir a edição, dar a volta com o Tab dentro dela e fechar @SHELL-43', async ({ page }) => {
  await entrar(page);
  await acionar(page, secao(page, 'Vendas'));
  const editar = page.getByTitle('Editar venda').first();
  await acionar(page, editar);
  const janela = page.getByRole('dialog', { name: 'Editar Venda' });
  await expect(janela).toBeVisible();
  // O foco não sai da janela.
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press('Tab');
    expect(await janela.evaluate((e) => e.contains(document.activeElement))).toBe(true);
  }
  await acionar(page, janela.getByRole('button', { name: 'Cancelar' }));
  await expect(janela).toHaveCount(0);
  await expect(editar).toBeFocused();
});

test('produtos: cadastrar com categoria e foto ao alcance, e definir o estoque @SHELL-43', async ({ page }) => {
  await entrar(page);
  await acionar(page, secao(page, 'Produtos'));
  await acionar(page, botao(page, 'Novo Produto'));
  const janela = page.getByRole('dialog', { name: 'Novo Produto' });
  await tabAte(page, janela.locator('input[type="file"]'));
  await tabAte(page, janela.getByLabel('Nome do Produto'));
  await page.keyboard.type('Produto do Teclado');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await expect(janela.getByLabel('Categoria')).not.toHaveValue('');
  await tabAte(page, janela.getByLabel(/Preço de Venda/));
  await page.keyboard.type('1500');
  await page.keyboard.press('Enter');
  await expect(janela).toHaveCount(0);
  await expect(botao(page, 'Editar produto: Produto do Teclado')).toBeVisible();

  await acionar(page, botao(page, 'Estoque'));
  const deposito = page.getByLabel('Visualizar Estoque do Depósito');
  await tabAte(page, deposito);
  await page.keyboard.press('ArrowDown');
  await expect(deposito).not.toHaveValue('');
  await tabAte(page, page.getByPlaceholder('Buscar produto no estoque...'));
  await page.keyboard.type('Produto do Teclado');
  const definir = botao(page, 'Definir X: Produto do Teclado');
  await acionar(page, definir);
  await expect(page.getByLabel('Quantidade de Produto do Teclado')).toBeFocused();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('7');
  await page.keyboard.press('Enter');
  await expect(definir).toBeVisible();
  await expect(page.getByText('7un', { exact: true })).toBeVisible();
});

test('regras de preço: as abas, a janela da regra e a volta do foco @SHELL-43', async ({ page }) => {
  await entrar(page);
  await acionar(page, secao(page, 'Regras de Preço'));
  const editar = botao(page, `Editar: ${D.origemBeta.nome}`);
  await acionar(page, editar);
  const janela = page.getByRole('dialog', { name: 'Editar Regra de Preço' });
  await acionar(page, janela.getByRole('button', { name: /4\. Produtos Específicos/ }));
  await tabAte(page, janela.getByLabel(D.chaveiro.nome));
  await acionar(page, janela.getByRole('button', { name: 'Cancelar' }));
  await expect(janela).toHaveCount(0);
  await expect(editar).toBeFocused();
  await acionar(page, botao(page, /Promoções e Combos/));
  await expect(page.getByText(D.promoBottons.nome)).toBeVisible();
});

test('equipe e empresa: convidar um vendedor e criar uma loja @SHELL-43', async ({ page }) => {
  await entrar(page);
  await acionar(page, secao(page, 'Equipe'));
  await acionar(page, botao(page, 'Convidar por e-mail'));
  await expect(page.getByRole('textbox', { name: 'E-mail' })).toBeFocused();
  await page.keyboard.type('teclado@teste.local');
  await tabAte(page, page.getByLabel('Loja Principal'));
  await page.keyboard.type('Vend');
  await expect(page.getByLabel('Loja Principal')).toHaveValue('vendedor');
  await acionar(page, botao(page, 'Salvar'));
  await acionar(page, botao(page, /Convites \(1\)/));
  await expect(page.getByText('teclado@teste.local')).toBeVisible();

  await acionar(page, secao(page, 'Empresa'));
  await acionar(page, botao(page, 'Nova loja'));
  await expect(page.getByLabel('Nome da loja')).toBeFocused();
  await page.keyboard.type('Loja do Teclado');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Loja do Teclado', { exact: true })).toBeVisible();
});

test('plataforma: o motivo do acesso, as abas e um plano novo @SHELL-43', async ({ page, banco }) => {
  const agora = new Date();
  const admin = { uid: 'uid-admin-teclado', email: 'admin@teste.local', claims: { plataformaAdmin: true } };
  const aceite = (documento: string) => ({ documento, versao: '1.0', em: agora });
  await banco.emulador.criarConta(admin, SENHA_DO_EMULADOR);
  await banco.emulador.gravar([
    doc(`Usuarios/${admin.uid}`, {
      ...metaSemente(agora),
      nome: 'Admin',
      ultimoContexto: null,
      preferencias: {},
      aceites: [aceite('termos_uso'), aceite('politica_privacidade')],
    }),
  ]);
  await preencherLogin(page, admin.email);
  await expect(page.getByRole('heading', { name: 'Acesso da plataforma' })).toBeVisible({ timeout: 15_000 });
  await tabAte(page, page.getByLabel('Motivo do acesso'));
  await page.keyboard.type('Uso só com o teclado');
  await acionar(page, botao(page, 'Registrar e acessar'));
  await acionar(page, secao(page, 'Plataforma'));
  await acionar(page, botao(page, /Planos/));
  await acionar(page, botao(page, 'Novo plano'));
  await page.keyboard.type('teclado');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Plano do Teclado');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Plano do Teclado')).toBeVisible();
});

test('celular: a folha da venda abre e fecha pelo teclado, e o foco volta @SHELL-43', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await entrar(page);
  await acionar(page, botao(page, `Adicionar 1 unidade de "${D.bottonG.nome}"`));
  const abrir = botao(page, /Toque para fechar a venda/);
  await acionar(page, abrir);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(abrir).toBeFocused();
});
