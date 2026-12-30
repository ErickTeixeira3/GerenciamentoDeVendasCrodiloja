// Trocar de loja pelo app (F15-T05.d, AF-70; D-56): quem tem mais de uma loja vai à escolha, com os nomes, e volta.
import { entrar, expect, irPara, test } from './suporte/app';

test('[AF-70 corrigido] com a 2ª loja, "Trocar de loja" leva à escolha com os nomes, e a loja escolhida abre @SHELL-30', async ({
  page,
}) => {
  await entrar(page);
  const trocar = page.getByRole('button', { name: 'Trocar de loja' });
  await expect(trocar).toHaveCount(0);

  await irPara(page, 'Empresa');
  await page.getByRole('button', { name: 'Nova loja' }).click();
  await page.getByLabel('Nome da loja').fill('Filial Feiras');
  await page.getByRole('button', { name: 'Criar loja' }).click();
  await expect(page.getByText('Filial Feiras', { exact: true })).toBeVisible();

  // As lojas da conta são lidas ao abrir o app: a loja nova entra na lista na próxima abertura.
  await page.reload();
  await trocar.click();
  await expect(page.getByRole('heading', { name: 'Escolha a loja' })).toBeVisible();
  await page.getByRole('button', { name: 'Crodiloja · Filial Feiras' }).click();
  await expect(page.getByRole('button', { name: 'Vendas', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/e\/crodiloja\/l\/(?!principal\/)[^/]+\/pdv$/);

  await trocar.click();
  await page.getByRole('button', { name: 'Crodiloja · Loja Principal' }).click();
  await expect(page).toHaveURL(/\/e\/crodiloja\/l\/principal\/pdv$/);
  await expect(page.getByRole('button', { name: 'Vendas', exact: true })).toBeVisible();
});
