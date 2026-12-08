// Inicia os emuladores do Auth e do Firestore, com a interface (F0-T05).
//
// Uso: npm run emu          (parar: Ctrl+C no terminal ou `npm run emu:parar`)
// Vários agentes ao mesmo tempo: CRODILOJA_EMU_INSTANCIA=1 CRODILOJA_EMU_PROJETO=demo-t05 npm run emu
// O app (npm run dev) lê as mesmas variáveis e se conecta às mesmas portas.
//
// Cada instância roda numa pasta própria, fora do repositório, com a configuração gerada e os
// logs do emulador. O PID fica em `pid` nessa pasta, para o `emu:parar` encerrar só esta instância.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { configuracaoDoEmulador, pastaDaInstancia, pidDaInstancia, RAIZ } from './portas.mjs';

const { projeto, deslocamento, emuladores } = configuracaoDoEmulador();
const pasta = pastaDaInstancia(projeto, deslocamento);
const arquivoDoPid = path.join(pasta, 'pid');
const emExecucao = pidDaInstancia(pasta);
if (emExecucao) {
  throw new Error(`Já existe um emulador ${projeto} com deslocamento ${deslocamento} (PID ${emExecucao}). Pare com "npm run emu:parar".`);
}

const firebaseJson = JSON.parse(fs.readFileSync(path.join(RAIZ, 'firebase.json'), 'utf8'));
const configuracao = {
  firestore: { rules: path.join(RAIZ, firebaseJson.firestore.rules) },
  emulators: emuladores,
};
if (firebaseJson.firestore.indexes) configuracao.firestore.indexes = path.join(RAIZ, firebaseJson.firestore.indexes);
fs.writeFileSync(path.join(pasta, 'firebase.json'), JSON.stringify(configuracao, null, 2));

console.log(`Emulador: projeto ${projeto}, Firestore ${emuladores.firestore.port}, Auth ${emuladores.auth.port}, interface ${emuladores.ui.port}.`);
console.log(`Configuração e logs em ${pasta}`);
const firebase = path.join(RAIZ, 'node_modules', 'firebase-tools', 'lib', 'bin', 'firebase.js');
const processo = spawn(
  process.execPath,
  [firebase, 'emulators:start', '--only', 'auth,firestore', '--project', projeto, '--config', path.join(pasta, 'firebase.json')],
  { cwd: pasta, stdio: 'inherit' },
);
fs.writeFileSync(arquivoDoPid, String(processo.pid));
const limpar = () => fs.rmSync(arquivoDoPid, { force: true });
processo.on('exit', (codigo) => {
  limpar();
  process.exit(codigo ?? 0);
});
for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => processo.kill(sinal));
