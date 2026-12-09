// Para o emulador iniciado por `npm run emu` com as mesmas variáveis CRODILOJA_EMU_* (F0-T05).
//
// Uso: npm run emu:parar
// Encerra só a árvore de processos do PID gravado pela própria instância (o firebase-tools e o
// Java do Firestore). Nunca procura processos por nome: a máquina roda outros projetos.
import fs from 'node:fs';
import path from 'node:path';
import { encerrarArvore, instanciaDe, pidDaInstancia } from './portas.mjs';

const { projeto, deslocamento, pasta } = instanciaDe();
// Só devolve o PID se o processo existir e a linha de comando dele citar a pasta desta instância.
const pid = pidDaInstancia(pasta);
if (!pid) {
  console.log(`Nenhum emulador ${projeto} com deslocamento ${deslocamento} em execução.`);
  process.exit(0);
}

try {
  encerrarArvore(pid);
  console.log(`Emulador ${projeto} (PID ${pid}) encerrado.`);
} catch {
  console.log(`O processo ${pid} já não existia.`);
}
fs.rmSync(path.join(pasta, 'pid'), { force: true });
