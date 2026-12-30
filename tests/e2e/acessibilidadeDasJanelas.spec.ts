// O axe em cada tela, aba e janela, nos dois temas (F15-T03.d; AF-37, DoD-20). A F9-T07 cobria só o login, o PDV, as
// vendas, a lista de produtos e os preços; aqui entram as janelas, a administração, os termos, o convite e o acesso da
// plataforma.
import type { Page } from '@playwright/test';

import { SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { coletarAxe } from './suporte/acessibilidade';
import { entrar, expect, irPara, preencherLogin, test } from './suporte/app';
import { CONTA, D, doc, EMPRESA, metaSemente } from './suporte/dados';

const agora = () => new Date();
const aceites = () =>
  ['termos_uso', 'politica_privacidade'].map((documento) => ({ documento, versao: '1.0', em: agora() }));

for (const tema of ['light', 'dark'] as const) {
  test.describe(`tema ${tema === 'light' ? 'claro' : 'escuro'}`, () => {
    test.setTimeout(120_000);
    let erros: string[] = [];
    test.beforeEach(async ({ page }) => {
      erros = [];
      await page.addInitScript((t) => localStorage.setItem('crodiloja_theme', t), tema);
    });
    test.afterEach(() => expect(erros).toEqual([]));
    const conferir = async (page: Page, contexto: string) => {
      erros.push(...(await coletarAxe(page, contexto)));
    };
    /** Confere a janela aberta e a fecha: pelo botão dado, ou pelo "Fechar". */
    const conferirJanela = async (page: Page, contexto: string, fechar = 'Fechar') => {
      const janelas = page.getByRole('dialog');
      const janela = janelas.last();
      await expect(janela).toBeVisible();
      const abertas = await janelas.count();
      await conferir(page, contexto);
      await janela.getByRole('button', { name: fechar, exact: true }).first().click();
      await expect(janelas).toHaveCount(abertas - 1);
    };

    test('PDV: carrinho, categorias, origens, confirmação, folha do celular e venda registrada @SHELL-43', async ({
      page,
    }) => {
      await entrar(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', tema);
      await page.getByRole('button', { name: 'Ver todas' }).click();
      for (let i = 0; i < 3; i += 1) await page.getByTitle(D.bottonG.nome, { exact: true }).click();
      await conferir(page, 'PDV › carrinho com promoção');
      await page.getByTitle('Adicionar nova origem').click();
      await page.getByTitle('Renomear origem').first().click();
      await conferirJanela(page, 'Origens › renomeando');
      await page.getByTitle(`Sair (${CONTA.email})`).click();
      await conferir(page, 'Confirmação');
      await page.keyboard.press('Escape');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByText('Toque para fechar a venda').click();
      await conferir(page, 'PDV › folha do celular');
      await page.getByRole('dialog').getByTitle('Finalizar Venda').click();
      await expect(page.getByText('Venda Registrada!')).toBeVisible();
      await conferir(page, 'Venda registrada');
    });

    test('Vendas: histórico, lucro e edição @SHELL-43', async ({ page }) => {
      await entrar(page);
      await irPara(page, 'Vendas');
      await expect(page.getByTitle('Editar venda').first()).toBeVisible();
      await conferir(page, 'Vendas');
      await page.getByTitle('Editar venda').first().click();
      const janela = page.getByRole('dialog', { name: 'Editar Venda' });
      await janela.getByRole('button', { name: 'Adicionar Produto' }).click();
      await janela.getByPlaceholder('Buscar produto do catálogo por nome...').fill('e');
      await conferir(page, 'Editar venda › busca');
      await janela.getByRole('button', { name: new RegExp(`^${D.adesivo.nome}`) }).click();
      await conferirJanela(page, 'Editar venda › prévia do estoque');
    });

    test('Produtos: lista, estoque, categorias e coleções, com as janelas @SHELL-43', async ({ page }) => {
      await entrar(page);
      await irPara(page, 'Produtos');
      await page.getByRole('button', { name: 'Todas as categorias' }).click();
      await conferir(page, 'Produtos › filtro aberto');
      await page.keyboard.press('Escape');
      const busca = page.getByPlaceholder('Pesquisar por nome do produto...');
      await busca.fill(D.inativo.nome);
      await expect(page.getByRole('button', { name: `Ativar produto: ${D.inativo.nome}` })).toBeVisible();
      await conferir(page, 'Produtos › inativo');
      await busca.fill('');
      await page.getByRole('button', { name: 'Novo Produto' }).click();
      await conferirJanela(page, 'Produto novo');
      await page.getByTitle('Editar produto').first().click();
      await page.getByRole('dialog').getByRole('button', { name: 'Definir estoque' }).click();
      await conferirJanela(page, 'Produto › definir estoque');

      await page.getByRole('button', { name: 'Estoque', exact: true }).click();
      await expect(page.getByTitle('Histórico de movimentos').first()).toBeVisible();
      await conferir(page, 'Estoque');
      await page.getByRole('button', { name: /Reposição de Estoque/ }).click();
      await conferirJanela(page, 'Reposição em lote');
      await page.getByRole('button', { name: 'Transferir' }).click();
      await conferirJanela(page, 'Transferência');
      await page.getByTitle('Histórico de movimentos').first().click();
      await conferirJanela(page, 'Movimentos');
      await page.getByRole('button', { name: /Gerenciar Depósitos/ }).click();
      await conferir(page, 'Depósitos');
      await page.getByTitle('Excluir depósito').nth(1).click();
      await conferirJanela(page, 'Excluir depósito');
      await page
        .getByTitle(/Renomear/)
        .first()
        .click();
      await conferirJanela(page, 'Depósitos › renomeando');

      await page.getByRole('button', { name: /^Categorias/ }).click();
      await page.getByTitle('Alterar nome da categoria').first().click();
      await conferir(page, 'Categorias › renomeando');
      await page.getByRole('button', { name: /^Coleções/ }).click();
      await conferir(page, 'Coleções');
    });

    test('Regras de Preço: regra, promoção e formas de pagamento @SHELL-43', async ({ page }) => {
      await entrar(page);
      await irPara(page, 'Regras de Preço');
      await page.getByRole('button', { name: `Pausar: ${D.origemBeta.nome}` }).click();
      await expect(page.getByRole('button', { name: `Ativar: ${D.origemBeta.nome}` })).toBeVisible();
      await conferir(page, 'Regras › uma pausada');
      await page.getByRole('button', { name: 'Editar' }).first().click();
      for (const aba of [/^1\./, /^2\./, /^3\./, /^4\./]) {
        await page.getByRole('dialog').getByRole('button', { name: aba }).click();
        await conferir(page, `Regra › aba ${String(aba)}`);
      }
      await page.getByRole('dialog').getByRole('button', { name: 'Fechar', exact: true }).click();
      await page.getByRole('button', { name: /Promoções e Combos/ }).click();
      await expect(page.getByText(D.promoBottons.nome).first()).toBeVisible();
      await conferir(page, 'Promoções');
      await page.getByRole('button', { name: `Pausar: ${D.promoBottons.nome}` }).click();
      await expect(page.getByRole('button', { name: `Ativar: ${D.promoBottons.nome}` })).toBeVisible();
      await conferir(page, 'Promoções › uma pausada');
      await page.getByRole('button', { name: 'Editar' }).first().click();
      await conferirJanela(page, 'Promoção');
      await page.getByRole('button', { name: /Formas de Pagamento/ }).click();
      await expect(page.getByRole('button', { name: /Salvar Configurações/ })).toBeVisible();
      await conferir(page, 'Formas de pagamento');
      await page.getByLabel(/Ligar TAXA.*Pix/).check();
      await page
        .getByRole('group', { name: /TAXA.*Pix/ })
        .getByRole('button', { name: 'R$' })
        .click();
      await conferir(page, 'Formas de pagamento › taxa em valor');
    });

    test('Equipe e Empresa, com as janelas @SHELL-43', async ({ page }) => {
      await entrar(page);
      await irPara(page, 'Equipe');
      await expect(page.getByText(CONTA.email)).toBeVisible();
      await conferir(page, 'Equipe');
      await page.getByRole('button', { name: 'Adicionar membro' }).click();
      await conferirJanela(page, 'Membro');
      await page.getByRole('button', { name: 'Convidar por e-mail' }).click();
      await conferirJanela(page, 'Convite novo');
      await irPara(page, 'Empresa');
      await expect(page.getByRole('heading', { name: 'Assinatura e Uso' })).toBeVisible();
      await conferir(page, 'Empresa');
      await page.getByRole('button', { name: 'Nova loja' }).click();
      await conferirJanela(page, 'Loja nova');
    });

    test('Plataforma: o motivo do acesso, o painel e as janelas @SHELL-43', async ({ page, banco }) => {
      const admin = { uid: 'uid-admin-axe', email: 'admin@teste.local', claims: { plataformaAdmin: true } };
      await banco.emulador.criarConta(admin, SENHA_DO_EMULADOR);
      await banco.emulador.gravar([
        doc(`Usuarios/${admin.uid}`, {
          ...metaSemente(agora()),
          nome: 'Admin',
          ultimoContexto: null,
          preferencias: {},
          aceites: aceites(),
        }),
      ]);
      await preencherLogin(page, admin.email);
      await expect(page.getByRole('heading', { name: 'Acesso da plataforma' })).toBeVisible({ timeout: 15_000 });
      await conferir(page, 'Acesso da plataforma');
      await page.getByLabel('Motivo do acesso').fill('Conferência de acessibilidade');
      await page.getByRole('button', { name: 'Registrar e acessar' }).click();
      await irPara(page, 'Plataforma');
      await page.getByRole('button', { name: 'Acessar' }).click();
      await conferirJanela(page, 'Acessar empresa');
      await conferir(page, 'Plataforma › empresas');
      await page.getByRole('button', { name: 'Nova empresa' }).click();
      await conferirJanela(page, 'Empresa nova');
      await page.getByRole('button', { name: /Planos/ }).click();
      await conferir(page, 'Plataforma › planos');
      await page.getByRole('button', { name: 'Editar' }).click();
      await conferirJanela(page, 'Plano');
      await page.getByRole('button', { name: /Erros do App/ }).click();
      await conferir(page, 'Plataforma › erros');
    });

    test.describe('primeira entrada', () => {
      test.use({ dados: { semAceiteTermos: true } });
      test('termos e convite @SHELL-43', async ({ page, banco }) => {
        await preencherLogin(page);
        await expect(page.getByRole('heading', { name: 'Termos e Privacidade' })).toBeVisible({ timeout: 15_000 });
        await conferir(page, 'Termos');
        const convite = {
          ...metaSemente(agora()),
          email: 'convidado@teste.local',
          papelEmpresa: null,
          lojas: { principal: 'vendedor' },
          situacao: 'pendente',
          expiraEm: new Date(Date.now() + 86_400_000),
        };
        await banco.emulador.gravar([doc(`${EMPRESA}/Convites/convite-axe`, convite)]);
        await page.goto('/convite/crodiloja/convite-axe');
        await expect(page.getByRole('heading', { name: 'Aceitar convite' })).toBeVisible();
        await conferir(page, 'Convite');
      });
    });
  });
}
