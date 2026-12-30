// Só leitura em todas as telas (F12-T04; AF-17, D-47): com a empresa suspensa ou a loja encerrada, o PDV não finaliza,
// o histórico não edita nem cancela, e Preços, Promoções e Formas não mostram as ações de escrita. As telas perguntam
// "pode fazer esta ação?" e a resposta já leva em conta a situação da empresa e da loja.
import { D } from './suporte/dados';
import { EMPRESA, entrar, expect, irPara, test } from './suporte/app';

const CASOS = [
  {
    nome: 'empresa suspensa',
    aviso: 'Empresa suspensa: modo somente leitura.',
    campos: { situacao: { stringValue: 'suspensa' } },
  },
  {
    nome: 'loja encerrada',
    aviso: 'Loja encerrada: modo somente leitura.',
    campos: { situacaoLojas: { mapValue: { fields: { principal: { stringValue: 'encerrada' } } } } },
  },
];

for (const caso of CASOS) {
  test(`[F12-T04] ${caso.nome}: PDV, Vendas, Preços, Promoções e Formas sem ações de escrita @SHELL-35`, async ({
    page,
    banco,
  }) => {
    await banco.alterar(EMPRESA, caso.campos);
    await entrar(page);
    await expect(page.getByText(caso.aviso)).toBeVisible();

    // PDV: o carrinho funciona, mas "Finalizar" fica desligado.
    await page.getByTitle(D.bottonG.nome, { exact: true }).click();
    const carrinho = page.getByRole('complementary', { name: 'Venda Atual' });
    await expect(carrinho.getByRole('button', { name: 'SOMENTE LEITURA' })).toBeDisabled();
    await expect(carrinho.getByTitle('Finalizar Venda')).toHaveCount(0);

    // Vendas: a lista aparece, sem "Editar" e sem "Cancelar".
    await irPara(page, 'Vendas');
    await expect(page.getByText(/^• /).first()).toBeVisible();
    await expect(page.getByTitle('Editar venda')).toHaveCount(0);
    await expect(page.getByTitle('Cancelar venda e estornar estoque')).toHaveCount(0);

    // Preços por Origem: a regra aparece (com "Ativa"), sem criar, pausar, editar ou excluir.
    await irPara(page, 'Regras de Preço');
    await expect(page.getByRole('heading', { name: 'Regras de Preço' })).toBeVisible();
    await expect(page.getByText('Ativa', { exact: true }).first()).toBeVisible();
    for (const nome of ['Nova Regra por Origem', 'Pausar', 'Ativar', 'Editar', 'Excluir']) {
      await expect(page.getByRole('button', { name: new RegExp(`^${nome}`) })).toHaveCount(0);
    }

    // Promoções: a promoção aparece, sem criar, pausar, editar ou excluir.
    await page.getByRole('button', { name: /Promoções e Combos/ }).click();
    await expect(page.getByText(D.promoBottons.nome)).toBeVisible();
    for (const nome of ['Nova Promoção', 'Pausar', 'Ativar', 'Editar', 'Excluir']) {
      await expect(page.getByRole('button', { name: new RegExp(`^${nome}`) })).toHaveCount(0);
    }

    // Formas de pagamento: os campos ficam desligados e "Salvar" não aparece.
    await page.getByRole('button', { name: /Formas de Pagamento/ }).click();
    const habilitar = page.getByRole('checkbox');
    await expect(habilitar.first()).toBeVisible();
    for (const campo of await habilitar.all()) await expect(campo).toBeDisabled();
    await expect(page.getByRole('button', { name: /Salvar Configurações/ })).toHaveCount(0);
  });
}

for (const caso of CASOS) {
  test(`[AF-66 corrigido] ${caso.nome} com o app aberto: as telas passam à leitura sem recarregar, e Produtos não oferece gravar @SHELL-35`, async ({
    page,
    banco,
  }) => {
    await entrar(page);
    const finalizar = page.getByRole('complementary', { name: 'Venda Atual' });
    await page.getByTitle(D.bottonG.nome, { exact: true }).click();
    await expect(finalizar.getByTitle('Finalizar Venda')).toBeVisible();

    // Categorias, com um nome digitado, e Estoque num depósito, com os botões de gravar.
    await irPara(page, 'Produtos');
    await page.getByRole('button', { name: /^Categorias/ }).click();
    const novaCategoria = page.getByPlaceholder('Nome da nova categoria (ex: Chaveiros, Canecas...)');
    await expect(novaCategoria).toBeVisible();
    await expect(page.getByTitle('Alterar nome da categoria').first()).toBeVisible();

    await banco.alterar(EMPRESA, caso.campos);
    await expect(page.getByText(caso.aviso)).toBeVisible();
    await expect(novaCategoria).toHaveCount(0);
    await expect(page.getByTitle('Alterar nome da categoria')).toHaveCount(0);
    await expect(page.getByTitle('Excluir categoria')).toHaveCount(0);
    await page.getByRole('button', { name: /^Coleções/ }).click();
    await expect(page.getByTitle('Alterar nome da coleção')).toHaveCount(0);

    await page.getByRole('button', { name: 'Estoque', exact: true }).click();
    await page.locator('select', { has: page.locator('option[value="all"]') }).selectOption(D.depLoja);
    await expect(page.getByRole('button', { name: `Histórico de movimentos: ${D.bottonG.nome}` })).toBeVisible();
    await expect(page.getByTitle('Aumentar 1 unidade')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Definir/ })).toHaveCount(0);

    await irPara(page, 'PDV');
    await expect(finalizar.getByRole('button', { name: 'SOMENTE LEITURA' })).toBeDisabled();

    // A volta ao normal também chega sem recarregar.
    await banco.alterar(EMPRESA, {
      situacao: { stringValue: 'ativa' },
      situacaoLojas: { mapValue: { fields: { principal: { stringValue: 'ativa' } } } },
    });
    await expect(finalizar.getByTitle('Finalizar Venda')).toBeVisible();
    await expect(page.getByText(caso.aviso)).toHaveCount(0);
  });
}
