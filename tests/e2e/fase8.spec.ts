// Aceite E2E da Fase 8 (F8-T01, F8-T03, F8-T09, F8-T10, F8-T11, F8-T12, F8-T13; DoD-25).
import { resolverPermissoes } from '../../src/plataforma/acesso/acesso';
import { documentoParaRest, planejarCriacaoDeEmpresa } from '../../scripts/admin/lib/criacaoDeEmpresa';
import { SENHA_DO_EMULADOR } from '../../scripts/seed/lib/carga.mjs';
import { entrar, expect, irPara, preencherLogin, test } from './suporte/app';
import { CONTA, doc, EMPRESA, metaSemente } from './suporte/dados';

test.describe('Termos de uso e privacidade (F8-T13)', () => {
  test.use({ dados: { semAceiteTermos: true } });

  test('bloqueia acesso até aceitar termos e persiste aceites em Usuarios/{uid}', async ({ page, banco }) => {
    await page.goto('/');
    await preencherLogin(page, CONTA.email, SENHA_DO_EMULADOR);
    await expect(page.getByRole('heading', { name: 'Termos e Privacidade' })).toBeVisible();
    const continuar = page.getByRole('button', { name: 'Aceitar e continuar' });
    await expect(continuar).toBeDisabled();

    await page.getByRole('checkbox').check();
    await expect(continuar).toBeEnabled();
    await continuar.click();

    await expect(page.getByText('Venda Atual')).toBeVisible({ timeout: 15_000 });
    const usuarioDoc = await banco.documento(`Usuarios/${CONTA.uid}`);
    const aceites = usuarioDoc['aceites'] as { documento: string; versao: string }[];
    expect(aceites).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ documento: 'termos_uso', versao: '1.0' }),
        expect.objectContaining({ documento: 'politica_privacidade', versao: '1.0' }),
      ]),
    );
  });
});

test('Equipe e Empresa: gestão de membros/convites, uso do plano e nova loja (F8-T01, F8-T09, F8-T11, F8-T12)', async ({
  page,
}) => {
  await entrar(page);
  await irPara(page, 'Equipe');
  await expect(page.getByRole('heading', { name: 'Equipe' })).toBeVisible();
  await expect(page.getByText(CONTA.email)).toBeVisible();
  // Ninguém altera o próprio papel
  await expect(page.getByRole('button', { name: 'Editar' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Convidar por e-mail' }).click();
  await page.getByRole('textbox', { name: 'E-mail' }).fill('convidado@teste.local');
  await page.getByLabel('Loja Principal').selectOption('vendedor');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('button', { name: /Convites \(1\)/ }).click();
  await expect(page.getByText('convidado@teste.local')).toBeVisible();

  await irPara(page, 'Empresa');
  await expect(page.getByRole('heading', { name: 'Assinatura e Uso' })).toBeVisible();
  await page.getByRole('button', { name: 'Nova loja' }).click();
  await page.getByLabel('Nome da loja').fill('Filial Feiras');
  await page.getByRole('button', { name: 'Criar loja' }).click();
  await expect(page.getByText('Filial Feiras', { exact: true })).toBeVisible();
});

test('[F12-T03] a equipe não oferece um segundo titular: nem no membro novo, nem no convite (D-93) @SHELL-33', async ({
  page,
}) => {
  await entrar(page);
  await irPara(page, 'Equipe');
  await expect(page.getByRole('heading', { name: 'Equipe' })).toBeVisible();
  const papeis = ['Sem papel na empresa', 'Gerente da empresa'];

  await page.getByRole('button', { name: 'Adicionar membro' }).click();
  await expect(page.getByLabel('Papel na empresa').locator('option')).toHaveText(papeis);
  await page.getByRole('button', { name: 'Cancelar' }).click();

  await page.getByRole('button', { name: 'Convidar por e-mail' }).click();
  await expect(page.getByLabel('Papel na empresa').locator('option')).toHaveText(papeis);
});

test('DoD-25 e F8-T03: nova empresa começa vazia e isolada; vendedor da 2ª loja vê catálogo mas não vendas da 1ª nem custo', async ({
  page,
  banco,
}) => {
  const agora = new Date();
  const meta = metaSemente(agora);

  // 1) Nova empresa criada pelo planejador do script (F8-T09) com titular próprio
  const titularNova = { uid: 'uid-titular-nova-emp', email: 'nova@teste.local' };
  await banco.emulador.criarConta(titularNova, SENHA_DO_EMULADOR);
  const docsNova = (
    await planejarCriacaoDeEmpresa(
      {
        empresaId: 'empresa-nova',
        nome: 'Empresa Nova',
        titularUid: titularNova.uid,
        titularNome: 'Titular Nova',
        lojaId: 'principal',
        nomeDaLoja: 'Loja Matriz',
      },
      undefined,
      agora,
    )
  ).map((d) => ({ caminho: d.caminho, fields: documentoParaRest(d.dados) }));

  await banco.emulador.gravar([
    ...docsNova,
    doc(`Usuarios/${titularNova.uid}`, {
      ...meta,
      nome: 'Titular Nova',
      ultimoContexto: null,
      preferencias: {},
      aceites: [
        { documento: 'termos_uso', versao: '1.0', em: agora },
        { documento: 'politica_privacidade', versao: '1.0', em: agora },
      ],
    }),
  ]);

  await page.goto('/');
  await preencherLogin(page, titularNova.email, SENHA_DO_EMULADOR);
  await expect(page.getByText('Nenhum produto cadastrado ainda')).toBeVisible({ timeout: 15_000 });
  // Nada da Crodiloja aparece na empresa nova
  await expect(page.getByText('Botton Grande Azul')).toHaveCount(0);

  // 2) Segunda loja na Crodiloja com um vendedor exclusivo dela (F8-T03 + DoD-25)
  const vendFilial = { uid: 'uid-vend-filial', email: 'vendedor-filial@teste.local' };
  await banco.emulador.criarConta(vendFilial, SENHA_DO_EMULADOR);
  const permsVend = resolverPermissoes(null, { filial: 'vendedor' });
  await banco.emulador.gravar([
    doc(`${EMPRESA}/Lojas/filial`, {
      ...meta,
      nome: 'Loja Filial',
      situacao: 'ativa',
      localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' },
      marca: { logo: null, tema: 'padrao' },
    }),
    doc(`${EMPRESA}/Membros/${vendFilial.uid}`, {
      ...meta,
      uid: vendFilial.uid,
      nome: 'Vendedor Filial',
      papelEmpresa: null,
      lojas: { filial: 'vendedor' },
      permissoes: { empresa: [...permsVend.empresa], lojas: { filial: [...(permsVend.lojas['filial'] ?? [])] } },
      ativo: true,
    }),
    doc(`Usuarios/${vendFilial.uid}`, {
      ...meta,
      nome: 'Vendedor Filial',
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

  // Sair da empresa nova e entrar como vendedor da 2ª loja da Crodiloja
  await page.getByTitle(/Sair/).click();
  await page.getByRole('button', { name: 'Sim, sair' }).click();
  await expect(page.getByRole('button', { name: /Entrar no Sistema/ })).toBeVisible();

  await preencherLogin(page, vendFilial.email, SENHA_DO_EMULADOR);
  // Vê o catálogo da empresa (Botton Grande Azul)
  await expect(page.getByText('Botton Grande Azul')).toBeVisible({ timeout: 15_000 });
  // Não vê Regras de Preço, Equipe, Empresa nem Plataforma (F8-T03)
  await expect(page.getByRole('button', { name: 'Regras de Preço' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Equipe' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Empresa' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Plataforma' })).toHaveCount(0);

  // Não vê vendas da 1ª loja nem lucro
  await irPara(page, 'Vendas');
  await expect(page.getByText('Nenhuma venda nos últimos 31 dias')).toBeVisible();
  await expect(page.getByText('LUCRO BRUTO ESTIMADO')).toHaveCount(0);

  // Em Produtos, não vê custo nem botão Novo Produto
  await irPara(page, 'Produtos');
  await expect(page.getByRole('button', { name: /Novo Produto/ })).toHaveCount(0);
  await expect(page.getByText('Custo')).toHaveCount(0);
});

test('F8-T11: aceite de convite ponta a ponta em /convite/:empresaId/:conviteId com a conta criada pelo admin, entrando como vendedor (D-90) @SHELL-39', async ({
  page,
  banco,
}) => {
  await entrar(page);
  await irPara(page, 'Equipe');
  await page.getByRole('button', { name: 'Convidar por e-mail' }).click();
  await page.getByRole('textbox', { name: 'E-mail' }).fill('novo-vend@teste.local');
  await page.getByLabel('Loja Principal').selectOption('vendedor');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('button', { name: /Convites \(1\)/ }).click();
  await expect(page.getByText('novo-vend@teste.local')).toBeVisible();

  const convites = await banco.colecao(`${EMPRESA}/Convites`);
  expect(convites).toHaveLength(1);
  const conviteId = convites[0]!.id;

  // Sai da conta titular e acessa o link do convite sem autenticação
  await page.getByTitle(/Sair/).click();
  await page.getByRole('button', { name: 'Sim, sair' }).click();
  await expect(page.getByRole('button', { name: /Entrar no Sistema/ })).toBeVisible();

  // D-90 (F12-T05): com o cadastro público desligado, o convite só liga uma conta que já existe, e o admin cria a conta
  // de quem não tem. A tela explica isso e não oferece "Criar senha".
  await banco.emulador.criarConta({ uid: 'uid-novo-vend', email: 'novo-vend@teste.local' }, SENHA_DO_EMULADOR);
  await page.goto(`/convite/crodiloja/${conviteId}`);
  await expect(page.getByRole('heading', { name: 'Aceitar convite' })).toBeVisible();
  await expect(page.getByText(/só vale para uma conta que já existe/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Criar senha' })).toHaveCount(0);
  await page.getByLabel('Seu nome').fill('Novo Vendedor E2E');
  await page.getByLabel('E-mail').fill('novo-vend@teste.local');
  await page.getByLabel('Senha').fill(SENHA_DO_EMULADOR);
  await page.getByRole('button', { name: 'Aceitar convite' }).click();

  // Aceita termos na 1ª entrada e cai no PDV com papel de vendedor
  await expect(page.getByRole('heading', { name: 'Termos e Privacidade' })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Aceitar e continuar' }).click();

  await expect(page.getByText('Venda Atual')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Equipe' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Regras de Preço' })).toHaveCount(0);

  const conviteAtual = await banco.documento(`${EMPRESA}/Convites/${conviteId}`);
  expect(conviteAtual['situacao']).toBe('aceito');
});

test('F8-T12 e F8-T01: admin cria plano e empresa, acessa com AcessoDaPlataforma; gerente de loja multi-loja abre Equipe e Empresa', async ({
  page,
  banco,
}) => {
  const agora = new Date();
  const meta = metaSemente(agora);

  // Admin da plataforma com claim `plataformaAdmin: true`
  const adminConta = { uid: 'uid-admin-e2e', email: 'admin@teste.local', claims: { plataformaAdmin: true } };
  await banco.emulador.criarConta(adminConta, SENHA_DO_EMULADOR);
  await banco.emulador.gravar([
    doc(`Usuarios/${adminConta.uid}`, {
      ...meta,
      nome: 'Admin E2E',
      ultimoContexto: null,
      preferencias: {},
      aceites: [
        { documento: 'termos_uso', versao: '1.0', em: agora },
        { documento: 'politica_privacidade', versao: '1.0', em: agora },
      ],
    }),
  ]);

  await page.goto('/');
  await preencherLogin(page, adminConta.email, SENHA_DO_EMULADOR);
  // F12-T06 (AF-20): o admin não é membro da crodiloja e registra o motivo antes de a loja abrir.
  await expect(page.getByRole('heading', { name: 'Acesso da plataforma' })).toBeVisible({ timeout: 15_000 });
  await page.getByLabel('Motivo do acesso').fill('Cadastro de plano e empresa E2E');
  await page.getByRole('button', { name: 'Registrar e acessar' }).click();
  await expect(page.getByRole('button', { name: 'Plataforma', exact: true })).toBeVisible({ timeout: 15_000 });

  await irPara(page, 'Plataforma');
  await expect(page.getByRole('heading', { name: 'Plataforma' })).toBeVisible();

  // Cria novo plano versionado
  await page.getByRole('button', { name: /Planos/ }).click();
  await page.getByRole('button', { name: 'Novo plano' }).click();
  await page.getByLabel('ID do plano').fill('pro');
  await page.getByLabel('Nome', { exact: true }).fill('Profissional');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Profissional')).toBeVisible();

  // Cria nova empresa e acessa com registro obrigatório de AcessoDaPlataforma
  await page.getByRole('button', { name: /Empresas/ }).click();
  await page.getByRole('button', { name: 'Nova empresa' }).click();
  await page.getByLabel('ID da empresa').fill('cli-e2e');
  await page.getByLabel('Nome da empresa').fill('Cliente E2E');
  await page.getByLabel('UID do titular').fill('uid-tit-cli');
  await page.getByLabel('Nome do titular').fill('Ana Cliente');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Cliente E2E', { exact: true })).toBeVisible({ timeout: 10_000 });

  const linhaCli = page
    .locator('div', { hasText: 'Cliente E2E' })
    .filter({ has: page.getByRole('button', { name: 'Acessar' }) })
    .last();
  await linhaCli.getByRole('button', { name: 'Acessar' }).click();
  await page.getByLabel('Motivo do acesso').fill('Suporte inicial E2E');
  await page.getByRole('button', { name: 'Registrar e acessar' }).click();

  // Deve recarregar lojasDaConta e entrar na empresa recém-criada (não voltar para crodiloja)
  await expect(page).toHaveURL(/\/e\/cli-e2e\/l\/principal\//, { timeout: 15_000 });
  await expect(page.getByText('Nenhum produto cadastrado ainda')).toBeVisible({ timeout: 15_000 });

  const auditorias = await banco.colecao('Empresas/cli-e2e/Auditoria');
  expect(auditorias).toEqual(
    expect.arrayContaining([expect.objectContaining({ evento: 'AcessoDaPlataforma', resumo: 'Suporte inicial E2E' })]),
  );

  // Gerente de uma 2ª loja em empresa multi-loja consegue abrir Equipe e Empresa sem erro de permissão
  const gerFilial = { uid: 'uid-ger-filial', email: 'ger-filial@teste.local' };
  await banco.emulador.criarConta(gerFilial, SENHA_DO_EMULADOR);
  const permsGer = resolverPermissoes(null, { filial: 'gerente' });
  await banco.emulador.gravar([
    doc(`${EMPRESA}/Lojas/filial`, {
      ...meta,
      nome: 'Loja Filial',
      situacao: 'ativa',
      localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: 'America/Sao_Paulo' },
      marca: { logo: null, tema: 'padrao' },
    }),
    doc(`${EMPRESA}/Membros/${gerFilial.uid}`, {
      ...meta,
      uid: gerFilial.uid,
      nome: 'Gerente Filial',
      papelEmpresa: null,
      lojas: { filial: 'gerente' },
      permissoes: { empresa: [...permsGer.empresa], lojas: { filial: [...(permsGer.lojas['filial'] ?? [])] } },
      ativo: true,
    }),
    doc(`Usuarios/${gerFilial.uid}`, {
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

  await page.getByTitle(/Sair/).click();
  await page.getByRole('button', { name: 'Sim, sair' }).click();
  await expect(page.getByRole('button', { name: /Entrar no Sistema/ })).toBeVisible();

  await preencherLogin(page, gerFilial.email, SENHA_DO_EMULADOR);
  await expect(page.getByRole('button', { name: 'Equipe', exact: true })).toBeVisible({ timeout: 15_000 });
  await irPara(page, 'Equipe');
  await page.getByRole('button', { name: 'Convidar por e-mail' }).click();
  await expect(page.getByLabel('Loja Filial')).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();

  await irPara(page, 'Empresa');
  await expect(page.getByText('Loja Filial', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar loja (JSON)' })).toBeVisible();
});
