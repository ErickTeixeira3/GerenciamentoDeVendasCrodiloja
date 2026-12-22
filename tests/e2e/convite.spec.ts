// Convite e troca de conta (F12-T05; AF-19, RSK-20, F4-T06): na tela do convite, "Sair" segue a regra da troca de
// conta e só sai sem envios pendentes. A venda feita sem rede sobe quando a rede volta, e só então a conta sai.
import type { Page } from '@playwright/test';
import { EMPRESA, LOJA, abrirPdv, expect, test } from './suporte/app';
import { D, doc, metaSemente } from './suporte/dados';

/** Navega sem recarregar a página: sem rede, recarregar não abriria o app. */
const irPorDentro = (page: Page, caminho: string) =>
  page.evaluate((c) => {
    window.history.pushState(null, '', c);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, caminho);

test('[F12-T05] o convite não sai da conta com envios pendentes @SHELL-39 @SHELL-31', async ({
  page,
  context,
  banco,
}) => {
  const agora = new Date();
  await banco.emulador.gravar([
    doc(`${EMPRESA}/Convites/conv-e2e`, {
      ...metaSemente(agora),
      email: 'outra-pessoa@teste.local',
      papelEmpresa: null,
      lojas: { principal: 'vendedor' },
      situacao: 'pendente',
      expiraEm: new Date(agora.getTime() + 7 * 86_400_000),
    }),
  ]);
  const convite = '/convite/crodiloja/conv-e2e';
  const recusa = page.getByText('Entre com o e-mail outra-pessoa@teste.local para aceitar este convite.');
  const sair = page.getByRole('button', { name: 'Sair', exact: true });
  await abrirPdv(page);

  // Com rede, a tela do convite (carregada sob demanda) recusa a conta de outro e-mail e oferece "Sair".
  await irPorDentro(page, convite);
  await expect(recusa).toBeVisible({ timeout: 15_000 });
  await expect(sair).toBeVisible();
  await irPorDentro(page, '/e/crodiloja/l/principal/pdv');

  // Sem rede, uma venda fica pendente no aparelho.
  await page.getByTitle(D.chaveiro.nome, { exact: true }).click();
  await context.setOffline(true);
  const carrinho = page.getByRole('complementary', { name: 'Venda Atual' });
  await carrinho.getByTitle('Finalizar Venda').click();
  await expect(page.getByText('Venda Registrada!')).toBeVisible();
  await page.getByRole('button', { name: /Nova Venda/ }).click();

  // No convite, "Sair" espera os envios, não sai e diz por quê.
  await irPorDentro(page, convite);
  await expect(sair).toBeVisible({ timeout: 15_000 });
  await sair.click();
  await expect(page.getByText(/Há vendas ou alterações ainda não enviadas/)).toBeVisible({ timeout: 10_000 });
  await expect(sair).toBeVisible();
  const novas = async () => (await banco.colecao(`${LOJA}/Vendas`)).filter((v) => !v.id.startsWith('v-'));
  expect(await novas()).toHaveLength(0);

  // Com a rede de volta, a venda sobe e a conta sai; a tela passa a pedir a conta do convite.
  await context.setOffline(false);
  await expect.poll(async () => (await novas()).length, { timeout: 20_000 }).toBe(1);
  await sair.click();
  await expect(page.getByText(/só vale para uma conta que já existe/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByLabel('Senha')).toBeVisible();
});
