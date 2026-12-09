// Caracterização do shell (F0-T12): login, tema, abas, origem atual e logout.
import { D, tipar } from './suporte/dados';
import { entrar, expect, irPara, seletorDeOrigem, test } from './suporte/app';

test('index.html: idioma, título e versão no login @SHELL-14 @SHELL-27 @SHELL-26', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Crodiloja - PDV de Vendas');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('.versao-do-app--login')).toHaveText(/^v\d+\.\d+\.\d+\+[0-9a-f]{7}(\.mod)?$/);
  await expect(page.getByText(/esqueci|cadastr/i)).toHaveCount(0);
});

test('mensagens de erro do login @SHELL-23 @SHELL-24', async ({ page }) => {
  await page.goto('/');
  // Os campos têm `required`: com eles vazios, a validação do navegador barra o envio antes da
  // mensagem do app ("Por favor, preencha o e-mail e a senha."), que na prática não aparece.
  await page.getByRole('button', { name: /Entrar no Sistema/ }).click();
  expect(
    await page.getByPlaceholder('seu.email@exemplo.com').evaluate((e) => (e as HTMLInputElement).validity.valueMissing),
  ).toBe(true);
  await expect(page.getByText('Por favor, preencha o e-mail e a senha.')).toHaveCount(0);
  await page.getByPlaceholder('seu.email@exemplo.com').fill('usuario1@teste.local');
  await page.locator('input[type="password"]').fill('senha-errada');
  await page.getByRole('button', { name: /Entrar no Sistema/ }).click();
  await expect(page.getByText('E-mail ou senha incorretos.')).toBeVisible();
});

test('tema claro por padrão, alternância salva no aparelho @SHELL-06 @SHELL-07 @SHELL-08', async ({ page }) => {
  await entrar(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByTitle('Mudar para Modo Escuro').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('crodiloja_theme'))).toBe('dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('abas e versão na barra @SHELL-10 @SHELL-15 @SHELL-18 @SHELL-27', async ({ page }) => {
  await entrar(page);
  await expect(page.locator('.versao-do-app--barra')).toBeVisible();
  await irPara(page, 'Vendas');
  await expect(page.getByText('Histórico de Vendas')).toBeVisible();
  await irPara(page, 'Produtos');
  await expect(page.getByText('Catálogo & Categorias')).toBeVisible();
  await irPara(page, 'Regras de Preço');
  await expect(page.getByRole('heading', { name: 'Regras de Preço' })).toBeVisible();
});

test('origem atual: 1ª em A-Z, troca pela barra e fica salva no aparelho @SHELL-04 @SHELL-05 @SHELL-16', async ({
  page,
}) => {
  await entrar(page);
  await expect(seletorDeOrigem(page)).toHaveValue(D.origemAlpha.id);
  await seletorDeOrigem(page).selectOption(D.origemBeta.id);
  await page.reload();
  await expect(seletorDeOrigem(page)).toHaveValue(D.origemBeta.id);
});

test('[BUG A5] numa sessão que começou sem origem salva, qualquer mudança nas origens volta para a 1ª @SHELL-04', async ({
  page,
  banco,
}) => {
  await entrar(page);
  await seletorDeOrigem(page).selectOption(D.origemBeta.id);
  await expect(seletorDeOrigem(page)).toHaveValue(D.origemBeta.id);
  // Outro aparelho renomeia a Beta.
  await banco.alterar(`Eventos/${D.origemBeta.id}`, { nome: tipar('Beta Loja Centro') });
  await expect(seletorDeOrigem(page)).toHaveValue(D.origemAlpha.id);
});

test('logout pede confirmação @SHELL-19 @COMUM-01 @COMUM-02', async ({ page }) => {
  await entrar(page);
  await page.getByTitle('Sair (usuario1@teste.local)').click();
  await expect(page.getByText('Deseja realmente sair da sua conta?')).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByText('Deseja realmente sair da sua conta?')).toHaveCount(0);
  await page.getByTitle('Sair (usuario1@teste.local)').click();
  await page.getByRole('button', { name: 'Sim, sair' }).click();
  await expect(page.getByPlaceholder('seu.email@exemplo.com')).toBeVisible();
});
