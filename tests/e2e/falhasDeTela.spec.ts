// A tela que não carrega (F15-T05.d, AF-67; SHELL-32): o "Tentar de novo" baixa de novo o arquivo que faltou.
import { entrar, expect, irPara, test } from './suporte/app';

test('[AF-67 corrigido] a seção que não carrega mostra o aviso, e "Tentar de novo" a abre quando o arquivo volta @SHELL-32', async ({
  page,
}) => {
  let falta = true;
  await page.route(/\/assets\/TelaDoHistorico-[\w-]+\.js$/, (rota) => (falta ? rota.abort() : rota.continue()));
  let cargas = 0;
  page.on('load', () => (cargas += 1));
  await entrar(page);
  await irPara(page, 'Vendas');
  // A 1ª falha da versão recarrega a página uma vez (F4-T04); a 2ª mostra o aviso, na mesma seção da URL.
  await expect(page.getByText('Algo deu errado na tela Vendas.')).toBeVisible({ timeout: 20_000 });
  expect(cargas).toBe(2);
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('Algo deu errado na tela Vendas.')).toBeVisible();

  falta = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('Histórico de Vendas')).toBeVisible();
  expect(cargas).toBe(2);
});
