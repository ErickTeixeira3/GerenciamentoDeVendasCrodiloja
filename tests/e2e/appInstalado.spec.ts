// O app instalado, com o service worker (F15-T05.d; AF-64, AF-65; DoD-18, D-44): abre e vende sem rede, e o "Atualizar
// agora" da versão mínima traz a versão publicada. O build e o servidor são próprios (`suporte/appInstalado.ts`).
import type { Page } from '@playwright/test';

import { construirVersao, ENDERECO_DO_APP_INSTALADO, ServidorDoApp } from './suporte/appInstalado';
import { abrirPdv, expect, LOJA, test } from './suporte/app';
import { D, doc } from './suporte/dados';

const ANTIGA = '1.0.0+aaaaaaa';
const NOVA = '1.1.0+bbbbbbb';
const servidor = new ServidorDoApp();
let pastas: Readonly<Record<'antiga' | 'nova', string>>;

test.use({ baseURL: ENDERECO_DO_APP_INSTALADO });
// Cada teste abre o app mais de uma vez.
test.describe.configure({ timeout: 60_000 });

test.beforeAll(async () => {
  test.setTimeout(180_000);
  pastas = { antiga: await construirVersao(ANTIGA), nova: await construirVersao(NOVA) };
});
test.beforeEach(async () => {
  servidor.publicar(pastas.antiga);
  await servidor.ligar();
});
test.afterEach(() => servidor.desligar());

/** O service worker instalado, com o app inteiro guardado no aparelho. */
const instalado = (page: Page) => page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
const versao = (page: Page, qual: string) => page.getByText(`v${qual}`, { exact: true }).first();

test('[AF-65] sem rede, o app instalado abre já logado, com o catálogo, e vende; a venda sobe quando a rede volta @SHELL-32 @PDVVEN-22', async ({
  page,
  context,
  banco,
}) => {
  await abrirPdv(page);
  await instalado(page);

  // Sem rede e sem o servidor do app: tudo o que abrir daqui em diante vem do aparelho.
  await context.setOffline(true);
  await servidor.desligar();
  await page.reload();
  await expect(page.getByText('Sem conexão')).toBeVisible();
  await page.getByTitle(D.chaveiro.nome, { exact: true }).click();
  await page.getByRole('complementary', { name: 'Venda Atual' }).getByTitle('Finalizar Venda').click();
  await expect(page.getByText('Venda Registrada!')).toBeVisible();
  await expect(page.getByText('Pendente de envio')).toBeVisible();

  const novas = async () => (await banco.colecao(`${LOJA}/Vendas`)).filter((v) => !v.id.startsWith('v-'));
  expect(await novas()).toHaveLength(0);
  await servidor.ligar();
  await context.setOffline(false);
  await expect.poll(async () => (await novas()).length, { timeout: 20_000 }).toBe(1);
});

test('[AF-64 corrigido] "Atualizar agora" instala a versão publicada e abre o app nela @SHELL-29', async ({
  page,
  banco,
}) => {
  await abrirPdv(page);
  await instalado(page);
  // Aberto de novo, o app já vem do aparelho: recarregar a página, sozinho, traz sempre a versão guardada.
  await page.reload();
  await expect(versao(page, ANTIGA)).toBeVisible();

  servidor.publicar(pastas.nova);
  await banco.emulador.gravar([doc('Sistema/app', { versaoMinimaApp: '1.1.0' })]);
  await expect(page.getByText('Atualização necessária')).toBeVisible();
  await page.getByRole('button', { name: 'Atualizar agora' }).click();
  await expect(versao(page, NOVA)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTitle(D.bottonG.nome, { exact: true })).toBeVisible();
  await expect(page.getByText('Atualização necessária')).toHaveCount(0);
});
