// Caracterização do shell (F0-T12): login, tema, abas, origem atual e logout.
import { readFileSync } from 'node:fs';

import { CONTA, D, LOJA as CAMINHO_LOJA, tipar } from './suporte/dados';
import { SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { entrar, expect, irPara, lerDaSessao, preencherLogin, seletorDeOrigem, test } from './suporte/app';

test('index.html: idioma, título e versão no login @SHELL-14 @SHELL-27 @SHELL-26', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Crodiloja - PDV de Vendas');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('.versao-do-app--login')).toHaveText(/^v\d+\.\d+\.\d+\+[0-9a-f]{7}(\.mod)?$/);
  // F8-T11 (D-41, D-48): "Esqueci minha senha" entrou no login; cadastro público continua fora da tela.
  await expect(page.getByRole('button', { name: 'Esqueci minha senha' })).toBeVisible();
  await expect(page.getByText(/cadastr/i)).toHaveCount(0);
});

// F11-T09 (AF-13, D-86): a versão mostrada é a da release do package.json (R9 = 2.0.1), seguida do commit do build.
test('a versão do login é a da release @SHELL-27', async ({ page }) => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  expect(version).not.toBe('0.0.0');
  await page.goto('/');
  await expect(page.locator('.versao-do-app--login')).toHaveText(
    new RegExp(`^v${version.replaceAll('.', '\\.')}\\+[0-9a-f]{7}(\\.mod)?$`),
  );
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
  await page.getByPlaceholder('seu.email@exemplo.com').fill(CONTA.email);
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

// F1-T03 (A5): invertido. Antes, qualquer mudança nas origens voltava a seleção para a 1ª.
test('[A5 corrigido] numa sessão que começou sem origem salva, mudanças nas origens mantêm a escolhida @SHELL-04', async ({
  page,
  banco,
}) => {
  await entrar(page);
  await seletorDeOrigem(page).selectOption(D.origemBeta.id);
  await expect(seletorDeOrigem(page)).toHaveValue(D.origemBeta.id);
  // Outro aparelho renomeia a Beta. O nome novo na lista prova que a mudança chegou.
  await banco.alterar(`${CAMINHO_LOJA}/Origens/${D.origemBeta.id}`, { nome: tipar('Beta Loja Centro') });
  await expect(seletorDeOrigem(page).locator('option', { hasText: 'Beta Loja Centro' })).toHaveCount(1);
  await expect(seletorDeOrigem(page)).toHaveValue(D.origemBeta.id);
  // F4-T01.b: a origem fica na chave da sessão (conta, empresa e loja), não mais em `crodiloja_event_id`.
  expect(await lerDaSessao(page, 'origens', 'atual')).toBe(D.origemBeta.id);
});

// F4-T01.b (M15): antes, uma origem salva que não existia mais ficava como a atual (filtro fantasma em Vendas).
test('[M15 corrigido] origem salva que não existe mais: vale a 1ª em A-Z @SHELL-04 @SHELL-05', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('semeado')) {
      sessionStorage.setItem('semeado', '1');
      localStorage.setItem('crodiloja_event_id', 'origem-excluida');
    }
  });
  await entrar(page);
  await expect(seletorDeOrigem(page)).toHaveValue(D.origemAlpha.id);
  await irPara(page, 'Vendas');
  await expect(page.locator('select').filter({ has: page.locator('option[value="ALL"]') })).toHaveValue(
    D.origemAlpha.id,
  );
});

test('a origem salva no aparelho antes da F4 passa para a chave da sessão @SHELL-05', async ({ page }) => {
  await page.addInitScript((id) => {
    if (!sessionStorage.getItem('semeado')) {
      sessionStorage.setItem('semeado', '1');
      localStorage.setItem('crodiloja_event_id', id);
    }
  }, D.origemBeta.id);
  await page.goto('/');
  await page.getByPlaceholder('seu.email@exemplo.com').fill(CONTA.email);
  await page.locator('input[type="password"]').fill(SENHA_DO_EMULADOR);
  await page.getByRole('button', { name: /Entrar no Sistema/ }).click();
  await expect(seletorDeOrigem(page)).toHaveValue(D.origemBeta.id, { timeout: 15_000 });
  expect(await lerDaSessao(page, 'origens', 'atual')).toBe(D.origemBeta.id);
  expect(await page.evaluate(() => localStorage.getItem('crodiloja_event_id'))).toBeNull();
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

// F4-T06.a (R-0097; plano §4.6): uma conta que não participa de nenhuma loja vê "Sem acesso" e não lê dados. Antes
// (F1-T08, M8), ela entrava e os 9 listeners falhavam por permission-denied; esse caminho do aviso fixo (DADOS-09)
// continua coberto pelos testes de unidade de `src/app/colecoesDaSessao.test.ts`.
test('[F4-T06] conta sem participação: "Sem acesso", sem ler dados, e o botão sai @SHELL-30', async ({
  page,
  banco,
}) => {
  const conta = { uid: 'conta-fora-das-regras', email: 'usuario9@teste.local' };
  await banco.emulador.criarConta(conta, SENHA_DO_EMULADOR);
  await page.goto('/');
  await page.getByPlaceholder('seu.email@exemplo.com').fill(conta.email);
  await page.locator('input[type="password"]').fill(SENHA_DO_EMULADOR);
  await page.getByRole('button', { name: /Entrar no Sistema/ }).click();
  await expect(page.getByRole('heading', { name: 'Sem acesso' })).toBeVisible();
  await expect(
    page.getByText('A conta usuario9@teste.local não participa de nenhuma loja', { exact: false }),
  ).toBeVisible();
  await expect(page.getByText(/Falha ao sincronizar os dados/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByPlaceholder('seu.email@exemplo.com')).toBeVisible();
});

// F4-T02.a (R-0078, D-24): a loja e a seção ficam na URL; recarregar mantém a seção e o voltar do navegador troca de tela.
const LOJA = '/e/crodiloja/l/principal';

test('[F4-T02] a seção fica na URL, sobrevive ao recarregamento e o voltar do navegador troca de tela @SHELL-10 @SHELL-18', async ({
  page,
}) => {
  await entrar(page);
  await expect(page).toHaveURL(`${LOJA}/pdv`);
  await irPara(page, 'Vendas');
  await expect(page).toHaveURL(`${LOJA}/vendas`);
  await expect(page.getByText('Histórico de Vendas')).toBeVisible();
  await irPara(page, 'Regras de Preço');
  await expect(page).toHaveURL(`${LOJA}/precos`);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Regras de Preço' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(`${LOJA}/vendas`);
  await expect(page.getByText('Histórico de Vendas')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(`${LOJA}/pdv`);
});

test('[F4-T02] sem login, qualquer caminho leva ao login; logado, caminho desconhecido ou de outra loja volta ao PDV @SHELL-10', async ({
  page,
}) => {
  await page.goto(`${LOJA}/vendas`);
  await expect(page).toHaveURL('/login');
  await entrar(page);
  await page.goto(`${LOJA}/nao-existe`);
  await expect(page).toHaveURL(`${LOJA}/pdv`);
  await page.goto('/e/outra/l/loja/vendas');
  await expect(page).toHaveURL(`${LOJA}/pdv`);
  await page.goto(`${LOJA}/produtos`);
  await expect(page.getByText('Catálogo & Categorias')).toBeVisible();
});

test('[M7 corrigido] trocar de seção não perde o filtro digitado em Produtos @SHELL-10', async ({ page }) => {
  // F4-T02.b (R-0079): as seções ficam montadas depois da 1ª visita, escondidas com o `<Activity>`.
  await entrar(page);
  await irPara(page, 'Produtos');
  const busca = page.getByPlaceholder('Pesquisar por nome do produto...');
  await busca.fill('Botton');
  await irPara(page, 'Vendas');
  await expect(page.getByText('Histórico de Vendas')).toBeVisible();
  await expect(busca).toBeHidden();
  await irPara(page, 'Produtos');
  await expect(busca).toHaveValue('Botton');
});

test('[F4-T02] abas internas de Produtos e Preços na URL: recarregar mantém, trocar de seção volta à última @SHELL-10 @PROD-02 @REGRA-02', async ({
  page,
}) => {
  // F4-T02.c (R-0080): as abas internas viram sub-rotas; o voltar do navegador também troca de aba interna.
  await entrar(page);
  await irPara(page, 'Produtos');
  await page.getByRole('button', { name: 'Estoque', exact: true }).click();
  await expect(page).toHaveURL(`${LOJA}/produtos/estoque`);
  await page.reload();
  await expect(page.getByPlaceholder('Buscar produto no estoque...')).toBeVisible();
  await irPara(page, 'Regras de Preço');
  await page.getByRole('button', { name: /Promoções e Combos/ }).click();
  await expect(page).toHaveURL(`${LOJA}/precos/promocoes`);
  await irPara(page, 'Produtos');
  await expect(page).toHaveURL(`${LOJA}/produtos/estoque`);
  await expect(page.getByPlaceholder('Buscar produto no estoque...')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(`${LOJA}/precos/promocoes`);
  await page.goBack();
  await expect(page).toHaveURL(`${LOJA}/precos`);
});

// F4-T04 (DoD-16): o login baixa só a entrada, o React e o Auth; o resto vem sob demanda. Depois do login, as telas
// das seções são baixadas antes de abertas, para abrirem sem rede.
const TELAS_SOB_DEMANDA = /\/assets\/(TelaDoPdv|TelaDoHistorico|TelaDeProdutos|TelaDePrecos)-[\w-]+\.js$/;

test('[F4-T04] o login não baixa o Firestore nem as seções; depois dele, as seções abrem sem rede @SHELL-32', async ({
  page,
  context,
}) => {
  const baixados = new Set<string>();
  page.on('requestfinished', (pedido) => baixados.add(new URL(pedido.url()).pathname));
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Entrar no Sistema/ })).toBeVisible();
  expect([...baixados].filter((p) => /\/assets\/(firestore|AppDaConta)-/.test(p) || TELAS_SOB_DEMANDA.test(p))).toEqual(
    [],
  );

  await entrar(page);
  await expect.poll(() => [...baixados].filter((p) => TELAS_SOB_DEMANDA.test(p)).length).toBe(4);
  await context.setOffline(true);
  await irPara(page, 'Vendas');
  await expect(page.getByText('Histórico de Vendas')).toBeVisible();
  await irPara(page, 'Produtos');
  await expect(page.getByText('Catálogo & Categorias')).toBeVisible();
  await irPara(page, 'Regras de Preço');
  await expect(page.getByRole('heading', { name: 'Regras de Preço' })).toBeVisible();
  await expect(page.getByText(/Algo deu errado/)).toHaveCount(0);
  await context.setOffline(false);
});

test('[F4-T04] uma seção que falha ao carregar (deploy novo) recarrega a página uma vez @SHELL-32', async ({
  page,
}) => {
  // Um deploy novo tira os arquivos da versão anterior: até a recarga, todo pedido do bloco da seção falha; depois
  // dela, o bloco carrega. (F5-T02.c: com CSS entre as dependências, o Vite também pré-carrega o próprio bloco, então
  // falhar só o 1º pedido não basta para simular o deploy.)
  let documentos = 0;
  page.on('domcontentloaded', () => (documentos += 1));
  let falhas = 0;
  let servidos = 0;
  await page.route(/\/assets\/TelaDoHistorico-[\w-]+\.js$/, (rota) => {
    if (documentos < 2) {
      falhas += 1;
      return rota.abort();
    }
    servidos += 1;
    return rota.continue();
  });
  let cargas = 0;
  page.on('load', () => (cargas += 1));
  // Só o login (o `entrar` lê a sessão na página). F11-T08 (AF-11): depois dele, o pré-carregamento da seção falha em
  // segundo plano e não recarrega a página; antes, a recarga vinha logo depois do login, no meio do uso.
  await preencherLogin(page);
  await expect(page.getByRole('button', { name: 'Vendas', exact: true })).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => falhas, { timeout: 15_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  expect(cargas).toBe(1);
  expect(await page.evaluate(() => sessionStorage.getItem('crodiloja_recarga_por_carga'))).toBeNull();
  // Abrir a seção que não carrega recarrega a página uma vez; depois da recarga, o bloco carrega.
  await irPara(page, 'Vendas');
  await expect.poll(() => cargas, { timeout: 15_000 }).toBe(2);
  await expect(page.getByText('Histórico de Vendas')).toBeVisible({ timeout: 15_000 });
  expect(servidos).toBeGreaterThan(0);
  expect(await page.evaluate(() => sessionStorage.getItem('crodiloja_recarga_por_carga'))).toMatch(/^\d+\.\d+\.\d+/);
});
