// Caracterização do PDV sem rede e troca de conta com envios pendentes (F3-T04, F4-T06.b).
import type { Page } from '@playwright/test';
import { SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { CONTA, D, EMPRESA_ID, PERMISSOES_TITULAR, doc, metaSemente } from './suporte/dados';
import { EMPRESA, LOJA, abrirPdv, chaveDaSessao, expect, test } from './suporte/app';

const carrinho = (page: Page) => page.getByRole('complementary', { name: 'Venda Atual' });
const adicionar = async (page: Page, nome: string) => {
  await page.getByTitle(nome, { exact: true }).click();
};

test.describe('sem rede', () => {
  test('[A6 corrigido] a venda é registrada no aparelho e chega ao banco quando a rede volta @PDVVEN-22 @PDVVEN-26', async ({
    page,
    context,
    banco,
  }) => {
    await abrirPdv(page);
    await adicionar(page, D.chaveiro.nome);
    await context.setOffline(true);
    await expect(page.getByText('Sem conexão')).toBeVisible();
    await carrinho(page).getByTitle('Finalizar Venda').click();
    await expect(page.getByText('Venda Registrada!')).toBeVisible();
    await expect(page.getByText('Pendente de envio')).toBeVisible();
    await expect(page.getByText('1 pendente(s)')).toBeVisible();
    const novas = async () => (await banco.colecao(`${LOJA}/Vendas`)).filter((v) => !v.id.startsWith('v-'));
    expect(await novas()).toHaveLength(0);
    await context.setOffline(false);
    await expect.poll(async () => (await novas()).length, { timeout: 20_000 }).toBe(1);
    await expect(page.getByText('1 pendente(s)')).toHaveCount(0);
    await expect(page.getByText('Sem conexão')).toHaveCount(0);
    const estFeira = await banco.documento(`${EMPRESA}/Estoques/${D.depFeira}`);
    expect(estFeira.porVariante).toMatchObject({ [D.chaveiro.id]: -1 });
  });

  test('[F4-T06] sair espera os envios pendentes; outra conta começa sem os dados da anterior @SHELL-31 @PDVVEN-22', async ({
    page,
    context,
    banco,
  }) => {
    await abrirPdv(page);
    await adicionar(page, D.chaveiro.nome);
    await context.setOffline(true);
    await carrinho(page).getByTitle('Finalizar Venda').click();
    await expect(page.getByText('Venda Registrada!')).toBeVisible();
    await page.getByRole('button', { name: /Nova Venda/ }).click();
    const sair = async () => {
      await page.getByTitle(`Sair (${CONTA.email})`).click();
      await page.getByRole('button', { name: 'Sim, sair' }).click();
    };
    await sair();
    await expect(page.getByText(/Há vendas ou alterações ainda não enviadas/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Vendas', exact: true })).toBeVisible();
    const novas = async () => (await banco.colecao(`${LOJA}/Vendas`)).filter((v) => !v.id.startsWith('v-'));
    expect(await novas()).toHaveLength(0);

    await context.setOffline(false);
    await expect.poll(async () => (await novas()).length, { timeout: 20_000 }).toBe(1);
    await sair();
    await expect(page.getByPlaceholder('seu.email@exemplo.com')).toBeVisible();
    expect(
      await page.evaluate((chave) => localStorage.getItem(chave), chaveDaSessao('origens', 'atual')),
    ).not.toBeNull();

    const titular = { uid: 'Lul5uQB8UNNxoDjoSF8DfjFKvUE3', email: 'usuario2@teste.local' };
    await banco.emulador.criarConta(titular, SENHA_DO_EMULADOR);
    const agora = new Date();
    await banco.emulador.gravar([
      doc(`${EMPRESA}/Membros/${titular.uid}`, {
        ...metaSemente(agora),
        uid: titular.uid,
        nome: titular.email,
        papelEmpresa: 'titular',
        lojas: {},
        permissoes: { empresa: PERMISSOES_TITULAR, lojas: {} },
        ativo: true,
      }),
      doc(`Usuarios/${titular.uid}`, {
        ...metaSemente(agora),
        nome: titular.email,
        ultimoContexto: null,
        preferencias: {},
        aceites: [
          { documento: 'termos_uso', versao: '1.0', em: agora },
          { documento: 'politica_privacidade', versao: '1.0', em: agora },
        ],
      }),
      doc(`${EMPRESA}/Uso/atual`, {
        atualizadoEm: agora,
        ultimaOperacao: 'semente-membro2',
        schemaVersao: 2,
        lojas: 1,
        produtos: 6,
        depositos: 2,
        membros: 2,
        fotos: 0,
      }),
    ]);
    expect(EMPRESA_ID).toBe('crodiloja');
    await page.getByPlaceholder('seu.email@exemplo.com').fill(titular.email);
    await page.locator('input[type="password"]').fill(SENHA_DO_EMULADOR);
    await page.getByRole('button', { name: /Entrar no Sistema/ }).click();
    await expect(page.getByTitle('Botton Grande Azul', { exact: true })).toBeVisible();
    const chaves = await page.evaluate(() => Object.keys(localStorage));
    expect(chaves.filter((c) => c.split(':')[1] === CONTA.uid)).toEqual([]);
    expect(chaves.some((c) => c.split(':')[1] === titular.uid)).toBe(true);
    expect(await novas()).toHaveLength(1);
  });

  test('[F11-T03] a venda recusada pelo servidor mostra o alerta, guarda o rascunho e grava em ErrosApp @PDVVEN-22 @PDVVEN-28', async ({
    page,
    banco,
  }) => {
    await abrirPdv(page);
    // O relógio do aparelho 10 minutos adiantado: a regra `noPassado` (até 5 min) recusa a venda no servidor.
    await page.clock.setFixedTime(new Date(Date.now() + 10 * 60_000));
    await adicionar(page, D.chaveiro.nome);
    await carrinho(page).getByTitle('Finalizar Venda').click();
    await expect(page.getByText('Venda Registrada!')).toBeVisible();
    await page.getByRole('button', { name: /Nova Venda/ }).click();
    await expect(page.getByText('1 venda(s) recusada(s)')).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => (await banco.colecao('ErrosApp')).length, { timeout: 20_000 }).toBe(1);
    const novas = async () => (await banco.colecao(`${LOJA}/Vendas`)).filter((v) => !v.id.startsWith('v-'));
    expect(await novas()).toHaveLength(0);
    await expect(carrinho(page).getByText(D.chaveiro.nome)).toHaveCount(0);
    await page.getByRole('button', { name: 'Restaurar no carrinho' }).click();
    await expect(carrinho(page).getByText(D.chaveiro.nome)).toBeVisible();
    await expect(page.getByText('1 venda(s) recusada(s)')).toHaveCount(0);
  });

  test('[F11-T03] depois de recarregar a página, a venda pendente continua pendente e se resolve quando o servidor confirma @PDVVEN-22', async ({
    page,
    banco,
  }) => {
    await abrirPdv(page);
    // Só os envios ao banco ficam bloqueados: as leituras seguem, e a página recarrega normalmente.
    const ENVIOS = '**/google.firestore.v1.Firestore/Write/**';
    await page.route(ENVIOS, (rota) => rota.abort());
    await adicionar(page, D.chaveiro.nome);
    await carrinho(page).getByTitle('Finalizar Venda').click();
    await expect(page.getByText('Venda Registrada!')).toBeVisible();
    await expect(page.getByText('1 pendente(s)')).toBeVisible();
    await page.reload();
    await expect(page.getByText('1 pendente(s)')).toBeVisible();
    const novas = async () => (await banco.colecao(`${LOJA}/Vendas`)).filter((v) => !v.id.startsWith('v-'));
    expect(await novas()).toHaveLength(0);
    await page.unroute(ENVIOS);
    await expect.poll(async () => (await novas()).length, { timeout: 60_000 }).toBe(1);
    await expect(page.getByText('1 pendente(s)')).toHaveCount(0, { timeout: 60_000 });
  });

  test('[F9-T05] exibe alerta quando o relógio do aparelho diverge mais de 5 minutos do servidor @SHELL-31', async ({
    page,
  }) => {
    await page.route('**/tema-inicial.js', async (route) => {
      const resposta = await route.fetch();
      await route.fulfill({
        response: resposta,
        headers: {
          ...resposta.headers(),
          date: new Date(Date.now() + 10 * 60_000).toUTCString(),
        },
      });
    });

    await abrirPdv(page);
    await expect(page.getByText('Relógio desajustado')).toBeVisible({ timeout: 10_000 });
  });
});
