// Acesso da plataforma em toda entrada (F12-T06; AF-20, D-71): o admin que não é membro da empresa registra o motivo
// antes de a loja abrir, também quando entra direto pela URL ou pela última loja lembrada. Nada da loja aparece antes
// do registro, e a entrada grava a última loja em `Usuarios/{uid}.ultimoContexto`.
import { SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { EMPRESA, expect, preencherLogin, test } from './suporte/app';
import { doc, metaSemente } from './suporte/dados';

const ADMIN = { uid: 'uid-admin-url', email: 'admin-url@teste.local', claims: { plataformaAdmin: true } };

test('[F12-T06] admin entrando pela URL registra o motivo antes de ver a loja @SHELL-37 @SHELL-38', async ({
  page,
  banco,
}) => {
  const agora = new Date();
  await banco.emulador.criarConta(ADMIN, SENHA_DO_EMULADOR);
  await banco.emulador.gravar([
    doc(`Usuarios/${ADMIN.uid}`, {
      ...metaSemente(agora),
      nome: 'Admin URL',
      ultimoContexto: null,
      preferencias: {},
      aceites: [
        { documento: 'termos_uso', versao: '1.0', em: agora },
        { documento: 'politica_privacidade', versao: '1.0', em: agora },
      ],
    }),
  ]);
  const acessos = async () =>
    (await banco.colecao(`${EMPRESA}/Auditoria`)).filter((a) => a['evento'] === 'AcessoDaPlataforma');

  // Pela última loja lembrada (a primeira da conta): o motivo vem antes de qualquer tela da loja.
  await preencherLogin(page, ADMIN.email);
  const titulo = page.getByRole('heading', { name: 'Acesso da plataforma' });
  await expect(titulo).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Venda Atual')).toHaveCount(0);
  await page.getByLabel('Motivo do acesso').fill('ab');
  await page.getByRole('button', { name: 'Registrar e acessar' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  expect(await acessos()).toHaveLength(0);

  // Pela URL, depois de recarregar: o registro vale para a carga do app, e o motivo é pedido de novo.
  await page.goto('/e/crodiloja/l/principal/vendas');
  await expect(titulo).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Histórico de Vendas')).toHaveCount(0);
  await page.getByLabel('Motivo do acesso').fill('Atendimento do chamado 42');
  await page.getByRole('button', { name: 'Registrar e acessar' }).click();

  await expect(page.getByText('Histórico de Vendas')).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/e\/crodiloja\/l\/principal\/vendas$/);
  expect(await acessos()).toEqual([expect.objectContaining({ resumo: 'Atendimento do chamado 42' })]);
  await expect
    .poll(async () => (await banco.documento(`Usuarios/${ADMIN.uid}`))['ultimoContexto'])
    .toEqual({ empresaId: 'crodiloja', lojaId: 'principal' });
});
