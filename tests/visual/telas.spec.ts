// Capturas de cada tela (F5-T01.a, D-81): as "antes" da F5 e a comparação de cada tela reescrita com elas. Sem
// redesenho (D-66): uma diferença só é aceita com motivo (bug corrigido ou acessibilidade), registrada no REGISTRO,
// e a captura daquela tela é gravada de novo no mesmo commit.
import { entrar, seletorDeOrigem } from '../e2e/suporte/app';
import { CONTA, D } from '../e2e/suporte/dados';
import { expect, fotografar, LAYOUTS, secao, test } from './suporte';

test('login', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByPlaceholder('seu.email@exemplo.com')).toBeVisible();
  await fotografar(page, 'login');
});

test.describe('PDV', () => {
  test.beforeEach(async ({ page }) => {
    await entrar(page);
    await expect(page.getByTitle(D.bottonG.nome, { exact: true })).toBeVisible();
  });

  test('vazio', async ({ page }) => {
    await fotografar(page, 'pdv-vazio');
  });

  // F5-T03.a: a grade de categorias aberta e o cabeçalho escondido ao rolar no celular deitado.
  test('categorias abertas', async ({ page }) => {
    await page.getByRole('button', { name: 'Ver todas' }).click();
    await fotografar(page, 'pdv-categorias-abertas');
  });

  test('cabeçalho oculto no celular deitado', async ({ page }) => {
    await page.setViewportSize(LAYOUTS['celular-deitado']);
    const busca = page.getByPlaceholder('Buscar por nome do produto...');
    await page.getByTitle(D.bottonG.nome, { exact: true }).hover();
    await page.mouse.wheel(0, 400);
    // A barra de busca (dois níveis acima do campo) termina a transição invisível.
    await expect.poll(() => busca.evaluate((e) => getComputedStyle(e.parentElement!.parentElement!).opacity)).toBe('0');
    // Com a barra recolhida, a lista vai até o fim: a posição não depende de quando a barra recolheu.
    await page.mouse.wheel(0, 2000);
    const noFim = () =>
      page.getByTitle(D.bottonG.nome, { exact: true }).evaluate((e) => {
        let lista: Element | null = e;
        while (lista && getComputedStyle(lista).overflowY !== 'auto') lista = lista.parentElement;
        return lista ? Math.ceil(lista.scrollTop + lista.clientHeight) >= lista.scrollHeight : false;
      });
    await expect.poll(noFim).toBe(true);
    await fotografar(page, 'pdv-cabecalho-oculto', ['celular-deitado']);
  });

  test('descontos promoções e desconto da regra', async ({ page }) => {
    const carrinho = page.getByRole('complementary', { name: 'Venda Atual' });
    // 3 bottons: promoção por lote e pix de 10%; o desconto manual soma aos automáticos (F7-T01, M6).
    for (let i = 0; i < 3; i += 1) await page.getByTitle(D.bottonG.nome, { exact: true }).click();
    await expect(carrinho.getByText(D.promoBottons.nome)).toBeVisible();
    await carrinho.getByPlaceholder('0,00').fill('5');
    await expect(carrinho.getByRole('button', { name: 'Desligar todos' })).toBeVisible();
    await fotografar(page, 'pdv-descontos');
    // Na origem com regra e no crédito: o desconto da regra, já ligado (F7-T02), e as etiquetas dela.
    await carrinho.getByRole('button', { name: 'Limpar' }).click();
    await seletorDeOrigem(page).selectOption(D.origemBeta.id);
    await page.getByTitle(D.chaveiro.nome, { exact: true }).click();
    await carrinho.getByRole('button', { name: /^Crédito/ }).click();
    await expect(carrinho.getByRole('switch', { name: 'Desconto da regra (10%)' })).toBeVisible();
    await fotografar(page, 'pdv-desconto-da-regra', ['tablet', 'celular-deitado']);
  });

  test('com carrinho, folha e venda registrada', async ({ page }) => {
    await page.getByTitle(D.bottonG.nome, { exact: true }).click();
    await page.getByTitle(D.chaveiro.nome, { exact: true }).click();
    await page.getByTitle(D.chaveiro.nome, { exact: true }).click();
    await fotografar(page, 'pdv-carrinho');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByText('Toque para fechar a venda').click();
    await fotografar(page, 'pdv-folha', ['celular-em-pe']);
    await page.keyboard.press('Escape');
    await page.reload();
    await expect(page.getByTitle(D.bottonG.nome, { exact: true })).toBeVisible();
    await page.getByTitle('Finalizar Venda').click();
    await expect(page.getByText('Venda Registrada!')).toBeVisible();
    // O aviso some sozinho; a captura é do modal, sem ele.
    await expect(page.getByText('Venda registrada com sucesso!')).toHaveCount(0);
    await fotografar(page, 'pdv-venda-registrada');
  });
});

test.describe('Vendas', () => {
  test('histórico e edição', async ({ page }) => {
    await entrar(page);
    await page.goto(secao('vendas'));
    await expect(page.getByText('Histórico de Vendas')).toBeVisible();
    await expect(page.getByTitle('Editar venda').first()).toBeVisible();
    await fotografar(page, 'vendas');
    await page.getByTitle('Editar venda').first().click();
    await expect(page.getByRole('heading', { name: 'Editar Venda' })).toBeVisible();
    await fotografar(page, 'vendas-editar');
  });

  // F5-T04.b: a busca de produto aberta e a prévia do estoque com mudanças (um item a mais e um produto novo).
  test('edição com busca e prévia do estoque', async ({ page }) => {
    await entrar(page);
    await page.goto(secao('vendas'));
    await page.getByTitle('Editar venda').first().click();
    await expect(page.getByRole('heading', { name: 'Editar Venda' })).toBeVisible();
    await page.getByRole('spinbutton').first().fill('3');
    await page.getByRole('button', { name: 'Adicionar Produto' }).click();
    await page.getByPlaceholder('Buscar produto do catálogo por nome...').fill('e');
    await expect(page.getByRole('button', { name: new RegExp(`^${D.adesivo.nome}`) })).toBeVisible();
    await fotografar(page, 'vendas-editar-busca');
    await page.getByRole('button', { name: new RegExp(`^${D.adesivo.nome}`) }).click();
    const previa = page.getByText('Impacto no Estoque com esta edição:');
    await previa.scrollIntoViewIfNeeded();
    await expect(page.getByText(/baixará do estoque/).first()).toBeVisible();
    await fotografar(page, 'vendas-editar-previa');
  });
});

test.describe('Produtos', () => {
  test.beforeEach(async ({ page }) => {
    await entrar(page);
  });

  test('lista e formulário', async ({ page }) => {
    await page.goto(secao('produtos/lista'));
    await expect(page.getByTitle('Editar produto').first()).toBeVisible();
    await fotografar(page, 'produtos-lista');
    await page.getByTitle('Editar produto').first().click();
    await expect(page.getByText('Editar Produto')).toBeVisible();
    await fotografar(page, 'produtos-formulario');
  });

  test('estoque, reposição e depósitos', async ({ page }) => {
    await page.goto(secao('produtos/estoque'));
    await expect(page.getByPlaceholder('Buscar produto no estoque...')).toBeVisible();
    await expect(page.getByText(D.bottonG.nome).first()).toBeVisible();
    await fotografar(page, 'produtos-estoque');
    await page.getByRole('button', { name: /Reposição de Estoque/ }).click();
    await expect(page.getByText('Reposição de Estoque em Lote')).toBeVisible();
    await fotografar(page, 'produtos-reposicao');
    await page.keyboard.press('Escape');
    await page.reload();
    await page.getByRole('button', { name: /Gerenciar Depósitos/ }).click();
    await expect(page.getByText('Estoque da loja').first()).toBeVisible();
    await fotografar(page, 'produtos-depositos');
  });

  // F15-T03: as janelas da F7 (transferência, movimentos e exclusão de depósito), sem captura até aqui.
  test('transferência, movimentos e exclusão de depósito', async ({ page }) => {
    await page.goto(secao('produtos/estoque'));
    await expect(page.getByText(D.bottonG.nome).first()).toBeVisible();
    await page.getByRole('button', { name: 'Transferir' }).click();
    await expect(page.getByRole('dialog', { name: 'Transferir entre Depósitos' })).toBeVisible();
    await fotografar(page, 'produtos-transferencia');
    await page.keyboard.press('Escape');
    await page.getByTitle('Histórico de movimentos').first().click();
    await expect(page.getByText('Nenhum movimento registrado para este produto.')).toBeVisible();
    await fotografar(page, 'produtos-movimentos');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /Gerenciar Depósitos/ }).click();
    await page.getByTitle('Excluir depósito').nth(1).click();
    await expect(page.getByRole('dialog', { name: 'Excluir Depósito' })).toBeVisible();
    await fotografar(page, 'produtos-excluir-deposito');
  });

  // F5-T02.c: o filtro aberto (MultiSelect) e a foto ampliada (Lightbox), gravadas como "antes" com o código anterior.
  test('filtro aberto', async ({ page }) => {
    await page.goto(secao('produtos/lista'));
    await page.getByRole('button', { name: 'Todas as categorias' }).click();
    await page.locator('label').filter({ hasText: D.catChaveiros.nome }).click();
    await expect(page.getByText('Marcar todas')).toBeVisible();
    await fotografar(page, 'produtos-filtro-aberto');
  });

  test('foto ampliada', async ({ page }) => {
    await page.goto(secao('produtos/lista'));
    await page.getByTitle('Editar produto').first().click();
    await expect(page.getByText('Editar Produto')).toBeVisible();
    const png = await page.evaluate(() => {
      const tela = document.createElement('canvas');
      tela.width = 240;
      tela.height = 160;
      const g = tela.getContext('2d');
      if (!g) throw new Error('sem canvas');
      g.fillStyle = '#0284c7';
      g.fillRect(0, 0, 240, 160);
      g.fillStyle = '#f8fafc';
      g.fillRect(40, 40, 160, 80);
      return tela.toDataURL('image/png').split(',')[1] ?? '';
    });
    await page
      .locator('input[type="file"]')
      .first()
      .setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    // o aviso aparece depois da conversão da foto: espera ele aparecer e sumir
    await expect(page.getByText('Foto anexada')).toBeVisible();
    await expect(page.getByText('Foto anexada')).toHaveCount(0);
    await page.getByTitle('Ver foto ampliada').click();
    await expect(page.locator('img[src^="data:"]')).toHaveCount(2);
    await fotografar(page, 'produtos-foto-ampliada');
  });

  test('categorias e coleções', async ({ page }) => {
    await page.goto(secao('produtos/categorias'));
    await expect(page.getByText(D.catChaveiros.nome).first()).toBeVisible();
    await fotografar(page, 'produtos-categorias');
    await page.goto(secao('produtos/colecoes'));
    await expect(page.getByText(D.colBrisa.nome).first()).toBeVisible();
    await fotografar(page, 'produtos-colecoes');
  });
});

test.describe('Preços', () => {
  test.beforeEach(async ({ page }) => {
    await entrar(page);
  });

  test('origens e regra', async ({ page }) => {
    await page.goto(secao('precos/origens'));
    await expect(page.getByRole('heading', { name: 'Regras de Preço' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editar' }).first()).toBeVisible();
    await fotografar(page, 'precos-origens');
    await page.getByRole('button', { name: 'Editar' }).first().click();
    await expect(page.getByText('1. Origem & Comissões')).toBeVisible();
    await fotografar(page, 'regra-geral');
    for (const [aba, nome] of [
      ['2. Preço por Categoria', 'regra-categorias'],
      ['3. Preço por Coleção', 'regra-colecoes'],
      ['4. Produtos Específicos', 'regra-produtos'],
    ] as const) {
      await page.getByText(aba).click();
      await fotografar(page, nome);
    }
  });

  test('promoções e promoção', async ({ page }) => {
    await page.goto(secao('precos/promocoes'));
    await expect(page.getByText(D.promoBottons.nome).first()).toBeVisible();
    await fotografar(page, 'precos-promocoes');
    await page.getByRole('button', { name: 'Editar' }).first().click();
    await expect(page.getByText('Editar Promoção')).toBeVisible();
    await fotografar(page, 'precos-promocao');
  });

  test('pagamentos', async ({ page }) => {
    await page.goto(secao('precos/pagamentos'));
    await expect(page.getByRole('button', { name: /Salvar Configurações/ })).toBeVisible();
    await fotografar(page, 'precos-pagamentos');
  });
});

test('origens', async ({ page }) => {
  await entrar(page);
  await page.getByTitle('Adicionar nova origem').click();
  await expect(page.getByTitle('Renomear origem').first()).toBeVisible();
  await fotografar(page, 'origens');
});

test('confirmação', async ({ page }) => {
  await entrar(page);
  await page.getByTitle(`Sair (${CONTA.email})`).click();
  await expect(page.getByRole('button', { name: 'Sim, sair' })).toBeVisible();
  await fotografar(page, 'confirmacao');
});
