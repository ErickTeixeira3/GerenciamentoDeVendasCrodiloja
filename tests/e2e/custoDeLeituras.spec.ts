// O custo de cada fluxo no Firestore, medido no emulador (F14-T04; plano §10, DoD-17). O build do emulador conta, por
// coleção, as leituras que o servidor cobraria, os pedidos e as escritas (`src/plataforma/infra/firebase/medidorDeCusto.ts`).
// Cada teste grava a sua medição em `test-results/custo-de-leituras.json` e a mostra no console, para o relatório da
// tarefa e a projeção da cota (`scripts/ops/lib/cotaCalculo.mjs`). Os dados são os sintéticos de `suporte/dados.ts`.
import fs from 'node:fs';
import path from 'node:path';
import type { Browser, Page } from '@playwright/test';
import { D } from './suporte/dados';
import { abrirPdv, type Banco, expect, irPara, LOJA, test } from './suporte/app';

interface Medicao {
  readonly leituras: Record<string, number>;
  readonly pedidos: Record<string, number>;
  readonly escritas: Record<string, number>;
}
interface MedidorNaPagina {
  ler(): Medicao;
  zerar(): void;
}

const soma = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
// O medidor do build do emulador, na página (o `evaluate` roda no navegador e não vê o que está fora da função).
const zerar = (page: Page) =>
  page.evaluate(() => (window as unknown as { __crodilojaCusto: MedidorNaPagina }).__crodilojaCusto.zerar());
const ler = (page: Page) =>
  page.evaluate(() => (window as unknown as { __crodilojaCusto: MedidorNaPagina }).__crodilojaCusto.ler());

/** Espera o aparelho parar de ler (duas medições iguais, com 1,5 s entre elas) e devolve a medição. */
async function medirQuandoParar(page: Page): Promise<Medicao> {
  let antes = '';
  for (let i = 0; i < 12; i += 1) {
    const agora = await ler(page);
    const chave = JSON.stringify(agora);
    if (chave === antes) return agora;
    antes = chave;
    await page.waitForTimeout(1500);
  }
  throw new Error('O aparelho não parou de ler em 18 s.');
}

const RELATORIO = path.join('test-results', 'custo-de-leituras.json');

function registrar(fluxo: string, m: Medicao): Medicao {
  const atual = fs.existsSync(RELATORIO) ? (JSON.parse(fs.readFileSync(RELATORIO, 'utf8')) as object) : {};
  const total = { leituras: soma(m.leituras), pedidos: soma(m.pedidos), escritas: soma(m.escritas) };
  fs.mkdirSync(path.dirname(RELATORIO), { recursive: true });
  fs.writeFileSync(RELATORIO, JSON.stringify({ ...atual, [fluxo]: { ...m, total } }, null, 2));
  console.log(`[custo] ${fluxo}: ${JSON.stringify(total)} ${JSON.stringify(m.leituras)}`);
  return m;
}

// O carrinho e o fim da venda, como em `pdv.spec.ts`.
const carrinho = (page: Page) => page.getByRole('complementary', { name: 'Venda Atual' });

async function vender(page: Page, banco: Banco, nome: string) {
  const antes = (await banco.colecao(`${LOJA}/Vendas`)).length;
  await page.getByTitle(nome, { exact: true }).click();
  await carrinho(page).getByTitle('Finalizar Venda').click();
  await expect(page.getByText('Venda Registrada!')).toBeVisible();
  await expect.poll(async () => (await banco.colecao(`${LOJA}/Vendas`)).length).toBe(antes + 1);
}

/** Outro aparelho: outro navegador, com o próprio cache, aberto no PDV com a mesma conta. */
async function abrirOutroAparelho(browser: Browser): Promise<Page> {
  const contexto = await browser.newContext({ baseURL: test.info().project.use.baseURL ?? '' });
  const outro = await contexto.newPage();
  await abrirPdv(outro);
  return outro;
}

const kpi = (page: Page, titulo: string) => page.getByText(titulo, { exact: true }).locator('xpath=..');

test('abertura do app no PDV, a frio e com o cache do aparelho', async ({ page }) => {
  await abrirPdv(page);
  const frio = registrar('aberturaAFrio', await medirQuandoParar(page));
  // [AF-30] Hoje o PDV ouve os saldos de todos os depósitos, que ele não mostra: a F14-T04.b tira esse listener.
  expect(frio.leituras['empresa/Estoques']).toBeGreaterThan(0);

  await page.reload();
  await expect(page.getByTitle(D.bottonG.nome, { exact: true })).toBeVisible();
  registrar('aberturaComCache', await medirQuandoParar(page));
});

test('uma venda no PDV e a repercussão dela no PDV de outro aparelho', async ({ page, browser, banco }) => {
  const outro = await abrirOutroAparelho(browser);
  await abrirPdv(page);
  await medirQuandoParar(page);
  await medirQuandoParar(outro);
  await zerar(page);
  await zerar(outro);

  await vender(page, banco, D.chaveiro.nome);
  const venda = registrar('vendaNoPdv', await medirQuandoParar(page));
  // A venda grava 5 documentos (venda, depósito, resumo, uso e auditoria; plano §10).
  expect(soma(venda.escritas)).toBe(5);
  // [AF-30] A venda chega ao PDV do outro aparelho só pelos saldos, que ele não mostra.
  expect(registrar('repercussaoNoPdv', await medirQuandoParar(outro)).leituras).toEqual({ 'empresa/Estoques': 1 });
  await outro.context().close();
});

test('histórico: abrir a aba Vendas e a repercussão de uma venda com ela aberta noutro aparelho', async ({
  page,
  browser,
  banco,
}) => {
  const outro = await abrirOutroAparelho(browser);
  await irPara(outro, 'Vendas');
  await expect(kpi(outro, 'FATURAMENTO TOTAL')).toContainText('R$ 23,00');

  await abrirPdv(page);
  await medirQuandoParar(page);
  await zerar(page);
  await irPara(page, 'Vendas');
  await expect(kpi(page, 'FATURAMENTO TOTAL')).toContainText('R$ 23,00');
  // [AF-50] Quem vê custo lê o `VendasCustos` de cada venda, também das v2, que não o têm.
  expect(registrar('abrirHistorico', await medirQuandoParar(page)).leituras['loja/VendasCustos']).toBeGreaterThan(0);

  await medirQuandoParar(outro);
  await zerar(outro);
  await irPara(page, 'PDV');
  await vender(page, banco, D.chaveiro.nome);
  await expect(outro.getByText('2 pedidos', { exact: true })).toBeVisible();
  // [AF-50] Cada venda, em qualquer aparelho, faz o histórico aberto reler as vendas do período, para o lucro.
  const repercussao = registrar('repercussaoNoHistorico', await medirQuandoParar(outro));
  expect(repercussao.leituras['loja/Vendas']).toBeGreaterThan(1);
  await outro.context().close();
});
