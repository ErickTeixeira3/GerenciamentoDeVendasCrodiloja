// Capturas das telas da administração (F15-T03; D-106): Equipe, Empresa e Plataforma, com as janelas de cada uma. São
// posteriores à base da F5 e nunca tinham sido fotografadas; as janelas ganharam fundo e painel na F15-T03.
import type { Page } from '@playwright/test';

import { emuladorDaInstancia, SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { entrar, irPara, preencherLogin } from '../e2e/suporte/app';
import { CONTA, doc, metaSemente } from '../e2e/suporte/dados';
import { DATA_FIXA, expect, fotografar, test } from './suporte';

/** Abre a janela pelo botão, fotografa e a fecha pelo "Cancelar". */
async function janela(page: Page, botao: string | RegExp, nome: string) {
  await page.getByRole('button', { name: botao, exact: true }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await fotografar(page, nome);
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test('equipe e empresa', async ({ page }) => {
  await entrar(page);
  await irPara(page, 'Equipe');
  await expect(page.getByText(CONTA.email)).toBeVisible();
  await fotografar(page, 'equipe');
  await janela(page, 'Convidar por e-mail', 'equipe-convite');
  await janela(page, 'Adicionar membro', 'equipe-membro');
  await irPara(page, 'Empresa');
  await expect(page.getByRole('heading', { name: 'Assinatura e Uso' })).toBeVisible();
  await fotografar(page, 'empresa');
  await janela(page, 'Nova loja', 'empresa-nova-loja');
});

test('plataforma', async ({ page }) => {
  const admin = { uid: 'uid-admin-visual', email: 'admin@teste.local', claims: { plataformaAdmin: true } };
  const emulador = emuladorDaInstancia(process.env);
  const aceite = (documento: string) => ({ documento, versao: '1.0', em: DATA_FIXA });
  await emulador.criarConta(admin, SENHA_DO_EMULADOR);
  await emulador.gravar([
    doc(`Usuarios/${admin.uid}`, {
      ...metaSemente(DATA_FIXA),
      nome: 'Admin',
      ultimoContexto: null,
      preferencias: {},
      aceites: [aceite('termos_uso'), aceite('politica_privacidade')],
    }),
  ]);
  await preencherLogin(page, admin.email);
  await expect(page.getByRole('heading', { name: 'Acesso da plataforma' })).toBeVisible();
  await page.getByLabel('Motivo do acesso').fill('Capturas de tela');
  await page.getByRole('button', { name: 'Registrar e acessar' }).click();
  await irPara(page, 'Plataforma');
  await expect(page.getByRole('button', { name: 'Acessar' })).toBeVisible();
  await fotografar(page, 'plataforma');
  await janela(page, /^Acessar: /, 'plataforma-acesso');
  await janela(page, 'Nova empresa', 'plataforma-empresa');
  await page.getByRole('button', { name: /Planos/ }).click();
  await janela(page, 'Novo plano', 'plataforma-plano');
  await janela(page, /^Editar: /, 'plataforma-plano-editar');
});
