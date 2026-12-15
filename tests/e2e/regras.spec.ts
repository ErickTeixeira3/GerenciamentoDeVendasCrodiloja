// Caracterização de Regras de Preço, Formas de Pagamento e Origens (F0-T12), e dos seeds automáticos.
import type { Page } from '@playwright/test';
import { D } from './suporte/dados';
import { EMPRESA, LOJA, entrar, expect, irPara, seletorDeOrigem, test } from './suporte/app';

async function abrirRegras(page: Page) {
  await entrar(page);
  await irPara(page, 'Regras de Preço');
  await expect(page.getByRole('heading', { name: 'Regras de Preço' })).toBeVisible();
}

test('abas com contagens; abre em Preços por Origem @REGRA-01 @REGRA-02', async ({ page }) => {
  await abrirRegras(page);
  await expect(page.getByRole('button', { name: /Preços por Origem\s*\(?1\)?/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Promoções e Combos\s*\(?1\)?/ })).toBeVisible();
});

test('formas de pagamento: lê o formato antigo e salva o novo com merge @REGRA-30 @REGRA-32 @REGRA-33 @DADOS-07', async ({
  page,
  banco,
}) => {
  await abrirRegras(page);
  await page.getByRole('button', { name: /Formas de Pagamento/ }).click();
  await page.getByRole('button', { name: /Salvar Configurações/ }).click();
  await expect(page.getByText('Taxas e descontos salvos com sucesso!')).toBeVisible();
  const cfg = await banco.documento(`${LOJA}/Configuracoes/formasPagamento`);
  expect(cfg.metodos).toMatchObject({
    dinheiro: {
      habilitado: true,
      desconto: { ativo: true, modo: 'valor', centavos: 200 },
      taxa: { ativo: false, modo: 'percentual', bp: 0 },
    },
    pix: {
      habilitado: true,
      desconto: { ativo: true, modo: 'percentual', bp: 1000 },
    },
  });
});

test.describe('sem promoções', () => {
  test.use({ dados: { semPromocoes: true } });

  // F1-T02 (A7, D-32): invertido. Antes, abrir a tela criava as 3 promoções padrão sozinho.
  test('[A7 corrigido] sem promoções, Regras de Preço não cria nenhuma e não oferece seed @REGRA-20 @REGRA-22', async ({
    page,
    banco,
  }) => {
    await abrirRegras(page);
    await page.getByRole('button', { name: /Promoções e Combos/ }).click();
    await expect(page.getByRole('heading', { name: 'Nenhuma Promoção Criada' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Criar Promoção' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Carregar Promoções Padrões/ })).toHaveCount(0);
    // O seed antigo rodava assim que as categorias chegavam e gravava em menos de 1 s.
    await page.waitForTimeout(1500);
    expect(await banco.colecao(`${EMPRESA}/Promocoes`)).toHaveLength(0);
    await expect(page.getByRole('heading', { name: 'Nenhuma Promoção Criada' })).toBeVisible();
  });
});

test.describe('sem produtos', () => {
  test.use({ dados: { semProdutos: true } });

  // F1-T02 (M21, D-32): invertido. Antes, o PDV vazio oferecia "Carregar Produtos de Teste".
  test('[M21 corrigido] PDV vazio só leva ao cadastro de produtos @PDVCAT-08', async ({ page, banco }) => {
    await entrar(page);
    await expect(page.getByText('Nenhum produto cadastrado ainda')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ir para Cadastro de Produtos' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Carregar Produtos de Teste/ })).toHaveCount(0);
    expect(await banco.colecao(`${EMPRESA}/Produtos`)).toHaveLength(0);
  });
});

test('origens: criar seleciona a nova @ORIG-01 @SHELL-17', async ({ page, banco }) => {
  // Sessão com origem já salva, para o bug A5 (coberto em shell.spec.ts) não desfazer a seleção.
  await page.addInitScript((id) => localStorage.setItem('crodiloja_event_id', id), D.origemAlpha.id);
  await entrar(page);
  await page.getByTitle('Adicionar nova origem').click();
  await page.getByPlaceholder('Ex: Shinobi Spirit').fill('Gama Evento');
  await page.getByRole('button', { name: 'Criar', exact: true }).click();
  await expect(page.getByText('Origem "Gama Evento" criada com sucesso!')).toBeVisible();
  const nova = (await banco.colecao(`${LOJA}/Origens`)).find((e) => e.nome === 'Gama Evento');
  expect(nova).toBeDefined();
  await expect(seletorDeOrigem(page)).toHaveValue(nova?.id ?? '');
});

// F5-T07: o modal só monta aberto, e o rascunho fica na sessão.
test('origens: o rascunho continua ao fechar e abrir @ORIG-06', async ({ page }) => {
  await entrar(page);
  await page.getByTitle('Adicionar nova origem').click();
  await page.getByPlaceholder('Ex: Shinobi Spirit').fill('Meio Digitado');
  await page.getByLabel('Depósito de estoque:').selectOption({ label: 'Feira' });
  await page.getByRole('button', { name: 'Fechar' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByTitle('Adicionar nova origem').click();
  await expect(page.getByPlaceholder('Ex: Shinobi Spirit')).toHaveValue('Meio Digitado');
  await expect(page.getByLabel('Depósito de estoque:')).toHaveValue(D.depFeira);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('origens: depósito por linha, renomear e excluir a atual @ORIG-03 @ORIG-04 @ORIG-05', async ({ page, banco }) => {
  await page.addInitScript((id) => localStorage.setItem('crodiloja_event_id', id), D.origemAlpha.id);
  await entrar(page);
  await page.getByTitle('Adicionar nova origem').click();
  await page.getByLabel(`Depósito de "${D.origemBeta.nome}"`).selectOption({ label: 'Feira' });
  await expect(page.getByText(`Depósito de "${D.origemBeta.nome}" atualizado!`)).toBeVisible();
  await expect
    .poll(async () => (await banco.documento(`${LOJA}/Origens/${D.origemBeta.id}`))['depositoId'])
    .toBe(D.depFeira);
  await expect(page.getByRole('dialog')).toBeVisible();

  const linhaBeta = page
    .getByRole('dialog')
    .locator('[role="presentation"]')
    .filter({ has: page.getByRole('button', { name: D.origemBeta.nome }) });
  await linhaBeta.getByTitle('Renomear origem').click();
  await page.getByLabel(`Novo nome de "${D.origemBeta.nome}"`).fill('Beta Renomeada');
  await page.getByRole('button', { name: 'Salvar nome' }).click();
  await expect(page.getByText('Origem atualizada!')).toBeVisible();
  await expect
    .poll(async () => (await banco.documento(`${LOJA}/Origens/${D.origemBeta.id}`))['nome'])
    .toBe('Beta Renomeada');

  const linhaAlpha = page
    .getByRole('dialog')
    .locator('[role="presentation"]')
    .filter({ has: page.getByRole('button', { name: D.origemAlpha.nome }) });
  await linhaAlpha.getByTitle('Excluir origem').click();
  await page.getByRole('button', { name: 'Sim, excluir' }).click();
  await expect(page.getByText(`Origem "${D.origemAlpha.nome}" excluída.`)).toBeVisible();
  await expect.poll(async () => (await banco.documento(`${LOJA}/Origens/${D.origemAlpha.id}`))['excluido']).toBe(true);
  await expect(seletorDeOrigem(page)).toHaveValue(D.origemBeta.id);
});
