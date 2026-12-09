// Homologação `crodiloja-hml` (F0-T08, D-39): configuração e contas. Nunca toca a produção.
//
// Uso (na raiz do repositório):
//   npm run hml:configurar   liga as APIs do Firestore e do Auth, cria o banco em southamerica-east1 e deixa o
//                            Auth só com e-mail e senha, com o cadastro desligado. Pode rodar de novo.
//   npm run hml:contas [-- --semente <pasta>]
//                            cria ou atualiza as contas da semente, com os mesmos UIDs. A senha vem de
//                            CRODILOJA_HML_SENHA (12 caracteres ou mais) e nunca é impressa nem gravada.
// Os documentos da semente entram pelo `npm run ops:restaurar -- --semente <pasta> --destino hml --tudo`.
import { setTimeout as esperar } from 'node:timers/promises';
import { abrirSemente, sementePadrao } from '../seed/lib/arquivos.mjs';
import { abrirSessaoNaHomologacao, PROJETO_HML, URLS } from './lib/homologacao.mjs';
import { RAIZ_DO_REPOSITORIO } from './lib/pastas.mjs';

const LOCAL_DO_BANCO = 'southamerica-east1';

/** @param {{ status: number, json: any }} r */
const falha = (r, oQue) =>
  new Error(`${oQue}: HTTP ${r.status} ${r.json?.error?.status ?? ''} ${r.json?.error?.message ?? ''}`.trim());

async function configurar(executar) {
  for (const servico of /** @type {const} */ (['firestore', 'identitytoolkit'])) {
    let r = await executar('POST', URLS.habilitar(servico), {});
    if (r.status !== 200) throw falha(r, `Ligar a API ${servico}`);
    while (r.json?.name && !r.json.done) {
      await esperar(3000);
      r = await executar('GET', URLS.operacao(r.json.name));
      if (r.status !== 200) throw falha(r, `Acompanhar a API ${servico}`);
    }
    console.log(`API ${servico}: ligada.`);
  }

  let banco = await executar('GET', URLS.banco);
  if (banco.status === 404) {
    let r = await executar('POST', URLS.criarBanco, { locationId: LOCAL_DO_BANCO, type: 'FIRESTORE_NATIVE' });
    // A API recém-ligada pode demorar alguns minutos para aceitar chamadas.
    for (let tentativa = 1; r.status === 403 && tentativa <= 10; tentativa += 1) {
      await esperar(20_000);
      r = await executar('POST', URLS.criarBanco, { locationId: LOCAL_DO_BANCO, type: 'FIRESTORE_NATIVE' });
    }
    if (r.status !== 200) throw falha(r, 'Criar o banco');
    for (let i = 0; i < 40; i += 1) {
      await esperar(3000);
      banco = await executar('GET', URLS.banco);
      if (banco.status === 200) break;
    }
  }
  if (banco.status !== 200) throw falha(banco, 'Ler o banco');
  if (banco.json.locationId !== LOCAL_DO_BANCO) throw new Error(`O banco está em ${banco.json.locationId}.`);
  console.log(`Firestore: banco (default) em ${banco.json.locationId}, ${banco.json.type}.`);

  let atual = await executar('GET', URLS.configDoAuth);
  if (atual.status === 404) {
    // Projeto novo: o Auth ainda não existe. A única API de inicialização liga o Firebase Authentication
    // with Identity Platform, sem custo no Spark (R-0025). O login por e-mail e senha é o mesmo da produção.
    const r = await executar('POST', URLS.iniciarAuth, {});
    if (r.status !== 200) throw falha(r, 'Inicializar o Auth');
    console.log('Auth: inicializado.');
    atual = await executar('GET', URLS.configDoAuth);
  }
  if (atual.status !== 200) throw falha(atual, 'Ler a configuração do Auth');
  const r = await executar(
    'PATCH',
    `${URLS.configDoAuth}?updateMask=signIn.email.enabled,signIn.email.passwordRequired,client.permissions.disabledUserSignup`,
    {
      signIn: { email: { enabled: true, passwordRequired: true } },
      client: { permissions: { disabledUserSignup: true } },
    },
  );
  if (r.status !== 200) throw falha(r, 'Configurar o Auth');
  const email = r.json?.signIn?.email ?? {};
  const cadastroDesligado = r.json?.client?.permissions?.disabledUserSignup === true;
  if (!email.enabled || !email.passwordRequired || !cadastroDesligado) throw new Error('O Auth não ficou como pedido.');
  console.log('Auth: e-mail e senha ligados; cadastro público desligado.');
}

async function contas(executar, pastaDaSemente) {
  const senha = process.env.CRODILOJA_HML_SENHA ?? '';
  if (senha.length < 12) throw new Error('Defina CRODILOJA_HML_SENHA, com 12 caracteres ou mais.');
  const { contas: daSemente } = abrirSemente(pastaDaSemente);
  for (const conta of daSemente) {
    const busca = await executar('POST', `${URLS.contas}:lookup`, { localId: [conta.uid] });
    if (busca.status !== 200) throw falha(busca, 'Buscar a conta');
    const existe = Boolean(busca.json?.users?.length);
    const r = existe
      ? await executar('POST', `${URLS.contas}:update`, { localId: conta.uid, email: conta.email, password: senha })
      : await executar('POST', URLS.contas, { localId: conta.uid, email: conta.email, password: senha });
    if (r.status !== 200) throw falha(r, `${existe ? 'Atualizar' : 'Criar'} a conta ${conta.email}`);
    const d = await executar('POST', `${URLS.contas}:update`, { localId: conta.uid, disableUser: conta.desabilitada });
    if (d.status !== 200) throw falha(d, `Marcar a situação da conta ${conta.email}`);
    console.log(`${conta.email}: ${existe ? 'atualizada' : 'criada'}${conta.desabilitada ? ', desabilitada' : ''}.`);
  }
}

try {
  const [comando, ...resto] = process.argv.slice(2);
  const semente = resto[0] === '--semente' && resto[1] ? resto[1] : sementePadrao();
  if (comando !== 'configurar' && comando !== 'contas')
    throw new Error('Uso: node scripts/ops/hml.mjs configurar|contas');
  const { conta, executar } = await abrirSessaoNaHomologacao(RAIZ_DO_REPOSITORIO);
  console.log(`Homologação ${PROJETO_HML}, conta ${conta}.`);
  if (comando === 'configurar') await configurar(executar);
  else await contas(executar, semente);
} catch (erro) {
  console.error(`Erro: ${erro instanceof Error ? erro.message : erro}`);
  process.exit(1);
}
