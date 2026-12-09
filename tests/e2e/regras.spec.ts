// Caracterização de Regras de Preço, Formas de Pagamento e Origens (F0-T12), e dos seeds automáticos.
import type { Page } from '@playwright/test';
import { D } from './suporte/dados';
import { entrar, expect, irPara, seletorDeOrigem, test } from './suporte/app';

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
  const cfg = await banco.documento('Configuracoes/formasPagamento');
  // O dinheiro estava no formato antigo: ganha `desconto` e `taxa`, e o merge mantém os campos antigos.
  expect(cfg.dinheiro).toMatchObject({
    desconto: { ativo: true, tipo: 'val', valor: 2 },
    taxa: { ativo: false, tipo: 'pct', valor: 0 },
    valor: 2,
  });
  expect(cfg.pix).toMatchObject({ desconto: { ativo: true, tipo: 'pct', valor: 10 } });
});

test.describe('sem promoções', () => {
  test.use({ dados: { semPromocoes: true } });

  test('[BUG A7] abrir Regras de Preço cria as promoções padrão sozinho @REGRA-20 @REGRA-22', async ({
    page,
    banco,
  }) => {
    await abrirRegras(page);
    // As 3 são gravadas uma depois da outra. Sem categoria "grande"/"pequeno", os alvos dos bottons
    // viram os produtos com esses nomes dentro das categorias de botton.
    await expect.poll(async () => (await banco.colecao('Promocoes')).length).toBe(3);
    const promocoes = Object.fromEntries((await banco.colecao('Promocoes')).map((p) => [p.nome, p]));
    expect(promocoes['Combo 3 Cartelas de Adesivos']).toMatchObject({
      tipoAlvo: 'categoria',
      alvoIds: [D.catAdesivos.id],
    });
    expect(promocoes['Combo 3 Bottons Grandes']).toMatchObject({ tipoAlvo: 'produto', alvoIds: [D.bottonG.id] });
    expect(promocoes['Combo 5 Bottons Pequenos']).toMatchObject({ tipoAlvo: 'produto', alvoIds: [D.bottonP.id] });
  });
});

test.describe('sem produtos', () => {
  test.use({ dados: { semProdutos: true } });

  test('[BUG M21] PDV vazio oferece "Carregar Produtos de Teste" @PDVCAT-08', async ({ page }) => {
    await entrar(page);
    await expect(page.getByText('Nenhum produto cadastrado ainda')).toBeVisible();
    await expect(page.getByRole('button', { name: /Carregar Produtos de Teste/ })).toBeVisible();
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
  const nova = (await banco.colecao('Eventos')).find((e) => e.nome === 'Gama Evento');
  expect(nova).toBeDefined();
  await expect(seletorDeOrigem(page)).toHaveValue(nova?.id ?? '');
});
