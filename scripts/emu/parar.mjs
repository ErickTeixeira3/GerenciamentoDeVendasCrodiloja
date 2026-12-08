// Para o emulador iniciado por `npm run emu` com as mesmas variáveis CRODILOJA_EMU_* (F0-T05).
//
// Uso: npm run emu:parar
// Encerra só a árvore de processos do PID gravado pela própria instância (o firebase-tools e o
// Java do Firestore). Nunca procura processos por nome: a máquina roda outros projetos.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { configuracaoDoEmulador, pastaDaInstancia, pidDaInstancia } from './portas.mjs';

const { projeto, deslocamento } = configuracaoDoEmulador();
const pasta = pastaDaInstancia(projeto, deslocamento);
const arquivoDoPid = path.join(pasta, 'pid');
// Só devolve o PID se o processo existir e a linha de comando dele citar a pasta desta instância.
const pid = pidDaInstancia(pasta);
if (!pid) {
  console.log(`Nenhum emulador ${projeto} com deslocamento ${deslocamento} em execução.`);
  process.exit(0);
}

try {
  if (process.platform === 'win32') {
    execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    process.kill(pid, 'SIGINT');
  }
  console.log(`Emulador ${projeto} (PID ${pid}) encerrado.`);
} catch {
  console.log(`O processo ${pid} já não existia.`);
}
fs.rmSync(arquivoDoPid, { force: true });
