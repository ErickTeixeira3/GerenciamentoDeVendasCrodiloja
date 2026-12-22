// A equipe vista pelo gerente de uma loja (F12-T07; AF-24, D-94): ele vê só os membros e os convites da loja dele; o
// titular, o vendedor e o convite da outra loja não aparecem.
import { resolverPermissoes, type PapelDaLoja } from '../../src/plataforma/acesso/acesso';
import { SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { expect, irPara, preencherLogin, test } from './suporte/app';
import { CONTA, doc, EMPRESA, metaSemente } from './suporte/dados';

test('[F12-T07] o gerente de uma loja vê só a equipe e os convites da loja dele (D-94) @SHELL-34', async ({
  page,
  banco,
}) => {
  const agora = new Date();
  const meta = metaSemente(agora);
  const membro = (uid: string, nome: string, lojas: Record<string, PapelDaLoja>) => {
    const p = resolverPermissoes(null, lojas);
    const porLoja = Object.fromEntries(Object.entries(p.lojas).map(([l, grupos]) => [l, [...grupos]]));
    return doc(`${EMPRESA}/Membros/${uid}`, {
      ...meta,
      uid,
      nome,
      papelEmpresa: null,
      lojas,
      permissoes: { empresa: [...p.empresa], lojas: porLoja },
      ativo: true,
    });
  };
  const convite = (id: string, email: string, lojaId: string) =>
    doc(`${EMPRESA}/Convites/${id}`, {
      ...meta,
      email,
      papelEmpresa: null,
      lojas: { [lojaId]: 'vendedor' },
      situacao: 'pendente',
      expiraEm: new Date(agora.getTime() + 7 * 86_400_000),
    });

  const gerente = { uid: 'uid-ger-filial', email: 'ger-filial@teste.local' };
  await banco.emulador.criarConta(gerente, SENHA_DO_EMULADOR);
  await banco.emulador.gravar([
    doc(`${EMPRESA}/Lojas/filial`, {
      ...meta,
      nome: 'Loja Filial',
      situacao: 'ativa',
      localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' },
      marca: { logo: null, tema: 'padrao' },
    }),
    membro(gerente.uid, 'Gerente Filial', { filial: 'gerente' }),
    membro('uid-vend-filial', 'Vendedora Filial', { filial: 'vendedor' }),
    membro('uid-vend-principal', 'Vendedor Principal', { principal: 'vendedor' }),
    convite('conv-filial', 'nova.filial@teste.local', 'filial'),
    convite('conv-principal', 'novo.principal@teste.local', 'principal'),
    doc(`Usuarios/${gerente.uid}`, {
      ...meta,
      nome: 'Gerente Filial',
      ultimoContexto: null,
      preferencias: {},
      aceites: [
        { documento: 'termos_uso', versao: '1.0', em: agora },
        { documento: 'politica_privacidade', versao: '1.0', em: agora },
      ],
    }),
  ]);
  await banco.alterar(EMPRESA, {
    situacaoLojas: { mapValue: { fields: { principal: { stringValue: 'ativa' }, filial: { stringValue: 'ativa' } } } },
  });

  await page.goto('/');
  await preencherLogin(page, gerente.email, SENHA_DO_EMULADOR);
  await expect(page.getByRole('button', { name: 'Equipe', exact: true })).toBeVisible({ timeout: 15_000 });
  await irPara(page, 'Equipe');

  await expect(page.getByRole('button', { name: 'Membros (2)' })).toBeVisible();
  await expect(page.getByText('Vendedora Filial')).toBeVisible();
  await expect(page.getByText('Vendedor Principal')).toHaveCount(0);
  await expect(page.getByText(CONTA.email)).toHaveCount(0);

  await page.getByRole('button', { name: 'Convites (1)' }).click();
  await expect(page.getByText('nova.filial@teste.local')).toBeVisible();
  await expect(page.getByText('novo.principal@teste.local')).toHaveCount(0);
});
