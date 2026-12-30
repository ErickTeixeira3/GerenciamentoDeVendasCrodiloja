// O custo de cada fluxo no Firestore, medido no emulador (F14-T04; plano §10, DoD-17). O build do emulador conta, por
// coleção, as leituras que o servidor cobraria, os pedidos e as escritas (`src/plataforma/infra/firebase/medidorDeCusto.ts`).
// Cada teste grava a sua medição em `test-results/custo-de-leituras.json` e a mostra no console, para o relatório da
// tarefa e a projeção da cota (`scripts/ops/lib/cotaCalculo.mjs`), que usa o custo de cada operação conferido aqui
// (`CUSTO_MEDIDO`, F14-T04.e). Os dados são os sintéticos de `suporte/dados.ts`.
import fs from 'node:fs';
import path from 'node:path';
import type { Browser, Page } from '@playwright/test';
import { CUSTO_MEDIDO } from '../../scripts/ops/lib/cotaCalculo.mjs';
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

// Dois aparelhos e as esperas até cada um parar de ler passam dos 30 s de um teste comum.
test.describe.configure({ timeout: 90_000 });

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
  // [AF-30 corrigido] O PDV não ouve os saldos, que ele não mostra (F14-T04.b): antes, a abertura lia `Estoques`.
  expect(frio.leituras['empresa/Estoques']).toBeUndefined();

  await page.reload();
  await expect(page.getByTitle(D.bottonG.nome, { exact: true })).toBeVisible();
  const comCache = registrar('aberturaComCache', await medirQuandoParar(page));
  // O custo da sessão e os pedidos, que a projeção da cota usa (§10). Cada coleção incremental custa a contagem e o
  // delta; aqui o delta traz todos os documentos, porque a semente grava o mesmo `atualizadoEm` em todos, e com o uso
  // ele traz só os alterados desde a última sincronização.
  const sessao = [
    'global/Sistema',
    'global/Usuarios',
    'empresa/Membros',
    'global/Empresas',
    'empresa/Lojas',
    'loja/Configuracoes/estoque',
    'loja/Configuracoes/formasPagamento',
  ];
  expect(soma(Object.fromEntries(sessao.map((c) => [c, comCache.leituras[c] ?? 0])))).toBe(
    CUSTO_MEDIDO.leiturasDaSessaoPorAbertura,
  );
  const incrementais = Object.keys(comCache.leituras).filter((c) => !sessao.includes(c));
  expect(incrementais).toHaveLength(CUSTO_MEDIDO.colecoesIncrementais);
  expect(incrementais.map((c) => comCache.pedidos[c])).toEqual(
    incrementais.map(() => CUSTO_MEDIDO.leiturasPorColecaoIncremental),
  );
  expect(soma(comCache.pedidos)).toBe(CUSTO_MEDIDO.pedidosPorAbertura);
});

test('uma venda no PDV e a repercussão dela no PDV de outro aparelho', async ({ page, browser, banco }) => {
  const outro = await abrirOutroAparelho(browser);
  // A tela de Produtos mostra os saldos e liga o listener deles; de volta ao PDV, ele desliga (F14-T04.b).
  await irPara(outro, 'Produtos');
  await expect(outro.getByRole('button', { name: 'Produtos (6)' })).toBeVisible();
  await irPara(outro, 'PDV');
  await abrirPdv(page);
  await medirQuandoParar(page);
  await medirQuandoParar(outro);
  await zerar(page);
  await zerar(outro);

  await vender(page, banco, D.chaveiro.nome);
  const venda = registrar('vendaNoPdv', await medirQuandoParar(page));
  // A venda grava 5 documentos (venda, depósito, resumo, uso e auditoria; plano §10) e não lê nada.
  expect(soma(venda.escritas)).toBe(CUSTO_MEDIDO.escritasPorVenda);
  expect(venda.leituras).toEqual({});
  // [AF-30 corrigido] A venda não custa leitura ao PDV do outro aparelho: antes, chegava pelos saldos.
  expect(registrar('repercussaoNoPdv', await medirQuandoParar(outro)).leituras).toEqual({});
  await outro.context().close();
});

test('histórico: abrir a aba Vendas, pedir o lucro e a repercussão de uma venda com ele aberto noutro aparelho', async ({
  page,
  browser,
  banco,
}) => {
  const outro = await abrirOutroAparelho(browser);
  await irPara(outro, 'Vendas');
  await expect(kpi(outro, 'FATURAMENTO TOTAL')).toContainText('R$ 23,00');
  await outro.getByRole('button', { name: 'Calcular lucro' }).click();
  await expect(kpi(outro, 'LUCRO BRUTO ESTIMADO')).toContainText('R$ 14,00');

  await abrirPdv(page);
  await medirQuandoParar(page);
  await zerar(page);
  await irPara(page, 'Vendas');
  await expect(kpi(page, 'FATURAMENTO TOTAL')).toContainText('R$ 23,00');
  // [AF-50 corrigido] Abrir o histórico não lê custos: o lucro só sai no botão (D-105), e o custo gravado
  // (`VendasCustos`) só é lido nas vendas migradas (F14-T04.c). Antes, lia o de cada venda, também das v2. E o histórico
  // não liga os saldos: só a edição de uma venda os ouve (F14-T04.d).
  const abrir = registrar('abrirHistorico', await medirQuandoParar(page));
  expect(abrir.leituras['loja/VendasCustos']).toBeUndefined();
  expect(abrir.leituras['empresa/Estoques']).toBeUndefined();
  // Os resumos do período são lidos uma vez só (os 3 dias com venda dos dados sintéticos): o 1º cálculo dos indicadores
  // espera o retrato do listener, em vez de os consultar de novo (F14-T04.e). A página ouvida traz a venda do período.
  expect(abrir.leituras).toEqual({
    'loja/Resumos': 3 * CUSTO_MEDIDO.leiturasDosResumosPorDiaComVenda,
    'loja/Vendas': 1,
  });
  expect(soma(abrir.pedidos)).toBe(CUSTO_MEDIDO.pedidosPorConsultaDoHistorico);

  await zerar(page);
  await page.getByRole('button', { name: 'Calcular lucro' }).click();
  await expect(kpi(page, 'LUCRO BRUTO ESTIMADO')).toContainText('R$ 14,00');
  // O pedido do lucro lê as vendas do período (aqui, a de hoje na origem Alpha), sem o custo gravado das v2.
  const lucro = registrar('lucroDoPeriodo', await medirQuandoParar(page));
  expect(lucro.leituras['loja/VendasCustos']).toBeUndefined();
  expect(lucro.leituras['loja/Vendas']).toBe(CUSTO_MEDIDO.leiturasPorVendaNoLucro);

  await medirQuandoParar(outro);
  await zerar(outro);
  await irPara(page, 'PDV');
  await vender(page, banco, D.chaveiro.nome);
  await expect(outro.getByText('2 pedidos', { exact: true })).toBeVisible();
  // [AF-50 corrigido] A venda não faz o histórico aberto reler as vendas do período para o lucro: o valor fica, com o
  // botão de recalcular. A página ouvida recebe só a venda nova, e os indicadores saem do resumo do dia que mudou, sem
  // reler a página e o período (F14-T04.d); os saldos não são ouvidos.
  await expect(outro.getByRole('button', { name: 'Recalcular' })).toBeVisible();
  await expect(kpi(outro, 'LUCRO BRUTO ESTIMADO')).toContainText('R$ 14,00');
  const repercussao = registrar('repercussaoNoHistorico', await medirQuandoParar(outro));
  expect(repercussao.leituras).toEqual({ 'loja/Resumos': 1, 'loja/Vendas': 1 });
  expect(soma(repercussao.leituras)).toBe(CUSTO_MEDIDO.leiturasPorVendaComVendasAberta);
  await outro.context().close();
});

test('histórico com filtros combinados: abrir, pedir o lucro e a repercussão de uma venda noutro aparelho', async ({
  page,
  browser,
  banco,
}) => {
  const outro = await abrirOutroAparelho(browser);
  await irPara(outro, 'Vendas');
  await expect(kpi(outro, 'FATURAMENTO TOTAL')).toContainText('R$ 23,00');
  await medirQuandoParar(outro);
  await zerar(outro);
  // A origem do topo já está escolhida; com a categoria, o banco não resolve o filtro sozinho, e o aparelho filtra.
  await outro.getByRole('button', { name: 'Todas as categorias' }).click();
  await outro.getByRole('checkbox', { name: D.catBottons.nome }).click();
  await expect(kpi(outro, 'FATURAMENTO TOTAL')).toContainText('R$ 20,00');
  // [AF-63 corrigido] A lista e os indicadores saem das mesmas vendas da origem no período, lidas uma vez (aqui, a de
  // hoje). Antes, a página e o período eram duas consultas, refeitas a cada venda.
  const abrir = registrar('filtroCombinado', await medirQuandoParar(outro));
  expect(abrir.leituras).toEqual({ 'loja/Vendas': CUSTO_MEDIDO.leiturasPorVendaNoFiltroCombinado });
  expect(abrir.pedidos).toEqual({ 'loja/Vendas': 1 });

  // O lucro do mesmo filtro não lê as vendas de novo.
  await zerar(outro);
  await outro.getByRole('button', { name: 'Calcular lucro' }).click();
  await expect(kpi(outro, 'LUCRO BRUTO ESTIMADO')).toContainText('R$ 12,00');
  expect(registrar('lucroDoFiltroCombinado', await medirQuandoParar(outro)).leituras).toEqual({});

  await abrirPdv(page);
  await vender(page, banco, D.bottonG.nome);
  await expect(outro.getByText('2 pedidos', { exact: true })).toBeVisible();
  const repercussao = registrar('repercussaoNoFiltroCombinado', await medirQuandoParar(outro));
  expect(repercussao.leituras).toEqual({ 'loja/Resumos': 1, 'loja/Vendas': 1 });
  expect(soma(repercussao.leituras)).toBe(CUSTO_MEDIDO.leiturasPorVendaComVendasAberta);
  expect(repercussao.pedidos).toEqual({});
  await outro.context().close();
});

test('editar um produto e a repercussão no PDV de outro aparelho', async ({ page, browser }) => {
  const outro = await abrirOutroAparelho(browser);
  await abrirPdv(page);
  await irPara(page, 'Produtos');
  await expect(page.getByRole('button', { name: 'Produtos (6)' })).toBeVisible();
  await medirQuandoParar(page);
  await medirQuandoParar(outro);
  await zerar(page);
  await zerar(outro);

  // Uma edição comum do cadastro: o produto sai da categoria (como em `vendas.spec.ts`).
  await page.locator('[class*="cartao"]', { hasText: D.bottonG.nome }).getByTitle('Editar produto').click();
  const modal = page.getByRole('dialog');
  await modal.locator('select').first().selectOption('');
  await modal.getByRole('button', { name: 'Atualizar Produto' }).click();
  await expect(page.getByText(/atualizado com sucesso/)).toBeVisible();
  const edicao = registrar('edicaoDeProduto', await medirQuandoParar(page));
  // O custo da edição, que a projeção da cota usa para as escritas administrativas (§10): o produto, a versão nova e a
  // auditoria.
  expect(edicao.escritas).toEqual({ 'empresa/Produtos': 2, 'empresa/Auditoria': 1 });
  expect(soma(edicao.escritas)).toBe(CUSTO_MEDIDO.escritasPorEdicaoDeProduto);
  // O outro aparelho recebe a edição pelo delta da sincronização incremental, sem reler o catálogo.
  const repercussao = registrar('repercussaoDaEdicao', await medirQuandoParar(outro));
  expect(repercussao.leituras).toEqual({ 'empresa/Produtos': CUSTO_MEDIDO.leiturasPorEdicaoNoOutroAparelho });
  await outro.context().close();
});
