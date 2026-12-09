// Deploy com trava (F0-T11, plano §3.2).
//
// Uso (na raiz do repositório):
//   npm run deploy:hml  -- [--so hosting,firestore:rules,firestore:indexes]
//   npm run deploy:prod -- [--so ...] [--confirmar <código>]
//
// - Homologação: publica direto. O build sai no modo `hml` (predeploy do firebase.json).
// - Produção: só um commit, com a cópia de trabalho limpa. Sem --confirmar, mostra o plano e o código
//   e aborta sem publicar nada. Com o código certo: lê a versão publicada (para o rollback), faz o
//   backup completo da produção (`backup:prod`) e só então publica. Siga o protocolo do AGENTS.md §6.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { FIREBASE_TOOLS } from '../emu/portas.mjs';
import { abrirSessaoDeLeitura } from '../ops/lib/leitura.mjs';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { ambiente, codigoDoDeploy, lerAlvos, mascararEmails, VARIAVEL_DA_CONFIRMACAO } from './lib/deploy.mjs';
import { estadoDoGit } from './lib/git.mjs';

/** @param {string} mensagem */
function abortar(mensagem) {
  console.error(`\n${mensagem} Nada foi publicado.`);
  process.exit(1);
}

/** Versão publicada no canal live do hosting, ou null. */
async function versaoPublicada(/** @type {string} */ projeto) {
  const sessao = await abrirSessaoDeLeitura(RAIZ_DO_REPOSITORIO, projeto);
  const url = `https://firebasehosting.googleapis.com/v1beta1/sites/${projeto}/channels/live/releases?pageSize=1`;
  const r = await sessao.ler('GET', url);
  const nome = r.status === 200 ? r.json?.releases?.[0]?.version?.name : null;
  return typeof nome === 'string' ? (nome.split('/').pop() ?? null) : null;
}

/** Roda o firebase-tools, com os e-mails da saída mascarados. */
function firebaseDeploy(/** @type {string[]} */ args, /** @type {NodeJS.ProcessEnv} */ env) {
  return new Promise((resolver) => {
    const filho = spawn(process.execPath, [FIREBASE_TOOLS, ...args], { cwd: RAIZ_DO_REPOSITORIO, env });
    filho.stdout.on('data', (d) => process.stdout.write(mascararEmails(String(d))));
    filho.stderr.on('data', (d) => process.stderr.write(mascararEmails(String(d))));
    filho.on('close', (codigo) => resolver(codigo));
  });
}

let opcoes;
let nome;
let alvos;
try {
  ({
    values: opcoes,
    positionals: [nome],
  } = parseArgs({
    allowPositionals: true,
    options: { so: { type: 'string' }, confirmar: { type: 'string' } },
  }));
  alvos = lerAlvos(opcoes.so);
} catch (e) {
  abortar(e instanceof Error ? e.message : String(e));
}
let alvo;
try {
  alvo = ambiente(nome ?? '');
} catch (e) {
  abortar(e instanceof Error ? e.message : String(e));
}
const { projeto, confirmacao } = /** @type {NonNullable<typeof alvo>} */ (alvo);
const { commit, sujo } = estadoDoGit(RAIZ_DO_REPOSITORIO);

console.log(
  `Deploy em ${projeto}: ${alvos?.join(', ')}; commit ${commit.slice(0, 7)}${sujo ? ' com mudanças não commitadas' : ''}.`,
);
const env = { ...process.env };
let rollback = null;

if (confirmacao) {
  if (sujo) abortar('A produção só recebe um commit: há mudanças não commitadas.');
  const codigo = codigoDoDeploy({ projeto, commit, alvos: /** @type {string[]} */ (alvos) });
  if (!opcoes?.confirmar) {
    abortar(`Código de confirmação: ${codigo}. Peça a confirmação (AGENTS.md §6) e repita com --confirmar ${codigo}.`);
  }
  if (String(opcoes?.confirmar).toUpperCase() !== codigo) {
    abortar(`O código ${opcoes?.confirmar} não confere com o deste deploy (${codigo}): o commit ou os alvos mudaram.`);
  }

  rollback = await versaoPublicada(projeto).catch(() => null);
  if (!rollback) abortar('Não consegui ler a versão publicada no hosting, que é a do rollback.');
  console.log(`Versão publicada agora (rollback): ${rollback}.`);

  console.log('\nBackup da produção antes do deploy:');
  const backup = spawnSync(
    process.execPath,
    [path.join('scripts', 'ops', 'backup-prod.mjs'), '--rotulo', `pre-deploy-${commit.slice(0, 7)}`],
    { cwd: RAIZ_DO_REPOSITORIO, stdio: 'inherit' },
  );
  if (backup.status !== 0) abortar('O backup falhou.');
  env[VARIAVEL_DA_CONFIRMACAO] = commit;
} else {
  delete env[VARIAVEL_DA_CONFIRMACAO];
}

const saida = await firebaseDeploy(
  ['deploy', '--only', /** @type {string[]} */ (alvos).join(','), '--project', projeto, '--non-interactive'],
  env,
);
if (saida !== 0) {
  console.error(`\nO deploy falhou (saída ${saida}). Confira o que foi publicado antes de tentar de novo.`);
  process.exit(1);
}
if (rollback) {
  console.log(
    `\nRollback do hosting: firebase hosting:clone ${projeto}@${rollback} ${projeto}:live` +
      '\nRegistre a ação no REGISTRO (AGENTS.md §3, item 7), com o código, o backup e a versão de rollback.',
  );
}
