// Predeploy do firebase.json (F0-T11): roda antes de publicar o hosting e o Firestore.
//
// Uso (pelo firebase-tools, que define GCLOUD_PROJECT): node scripts/deploy/predeploy.mjs <firestore|hosting>
//
// - Na produção, aborta se o deploy não veio do `npm run deploy:prod` confirmado para este commit.
// - No hosting, gera o build no modo do projeto (`hml` ou `production`); projeto desconhecido aborta.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { modoDoBuild, motivoParaBarrar, VARIAVEL_DA_CONFIRMACAO } from './lib/deploy.mjs';
import { estadoDoGit } from './lib/git.mjs';

const alvo = process.argv[2];
const projeto = process.env.GCLOUD_PROJECT;

try {
  if (alvo !== 'firestore' && alvo !== 'hosting') throw new Error('Uso: predeploy.mjs <firestore|hosting>.');
  const modo = modoDoBuild(projeto);
  const { commit, sujo } = estadoDoGit(RAIZ_DO_REPOSITORIO);
  const motivo = motivoParaBarrar({ projeto, commit, sujo, confirmado: process.env[VARIAVEL_DA_CONFIRMACAO] });
  if (motivo) throw new Error(motivo);

  if (alvo === 'hosting') {
    console.log(`Build no modo "${modo}" para ${projeto}.`);
    const vite = path.join(RAIZ_DO_REPOSITORIO, 'node_modules', 'vite', 'bin', 'vite.js');
    const r = spawnSync(process.execPath, [vite, 'build', '--mode', modo], {
      cwd: RAIZ_DO_REPOSITORIO,
      stdio: 'inherit',
    });
    if (r.status !== 0) throw new Error(`O build falhou (saída ${r.status}).`);
  }
} catch (e) {
  console.error(`\nDeploy barrado: ${e instanceof Error ? e.message : e} Nada foi publicado.`);
  process.exit(1);
}
