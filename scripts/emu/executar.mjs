// Roda um comando com um emulador próprio, que sobe antes e é encerrado depois (F0-T09).
//
// Uso: node scripts/emu/executar.mjs [--so auth,firestore] [--instancia auto|1-9] [--projeto demo-x] -- <comando>
// - `auto` (padrão) escolhe a instância mais alta, de 9 a 1, com todas as portas livres. A 0 fica para o
//   `npm run emu` do coordenador, e os executores usam as suas (AGENTS.md §9).
// - O projeto padrão é `demo-teste-<instância>`. A interface do emulador fica desligada.
// - O comando roda na raiz do repositório, com CRODILOJA_EMU_INSTANCIA e CRODILOJA_EMU_PROJETO definidos.
//   Os argumentos não podem ter espaços.
// - Os logs do emulador ficam em `emulador.log`, na pasta da instância. No fim, só a árvore do PID
//   gravado por esta execução é encerrada.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  aguardarEmuladores,
  encerrarArvore,
  iniciarEmuladores,
  instanciaDe,
  pidDaInstancia,
  portaLivre,
  portasDe,
  RAIZ,
} from './portas.mjs';

const separador = process.argv.indexOf('--');
const comando = separador < 0 ? [] : process.argv.slice(separador + 1);
const { values: op } = parseArgs({
  args: process.argv.slice(2, separador < 0 ? undefined : separador),
  options: {
    so: { type: 'string', default: 'auth,firestore' },
    instancia: { type: 'string', default: 'auto' },
    projeto: { type: 'string' },
  },
});
if (!comando.length) {
  console.error('Uso: node scripts/emu/executar.mjs [--so …] [--instancia …] [--projeto …] -- <comando>');
  process.exit(1);
}
if (comando.some((parte) => /\s/.test(parte))) {
  console.error('Os argumentos do comando não podem ter espaços.');
  process.exit(1);
}

const variaveis = (n) => ({
  CRODILOJA_EMU_INSTANCIA: String(n),
  CRODILOJA_EMU_PROJETO: op.projeto ?? `demo-teste-${n}`,
});

async function escolherInstancia() {
  if (op.instancia !== 'auto') return Number(op.instancia);
  for (let n = 9; n >= 1; n -= 1) {
    const { emuladores } = instanciaDe(variaveis(n), { semInterface: true });
    const livres = await Promise.all(portasDe(emuladores).map(portaLivre));
    if (livres.every(Boolean)) return n;
  }
  throw new Error('Nenhuma instância de 1 a 9 está com todas as portas livres.');
}

const numero = await escolherInstancia();
const env = { ...process.env, ...variaveis(numero) };
const instancia = instanciaDe(env, { semInterface: true });
if (pidDaInstancia(instancia.pasta)) {
  console.error(`A instância ${numero} (${instancia.projeto}) já está em uso.`);
  process.exit(1);
}
const arquivoDeLog = path.join(instancia.pasta, 'emulador.log');
const log = fs.openSync(arquivoDeLog, 'w');
const emulador = iniciarEmuladores(instancia, op.so, { stdio: ['ignore', log, log], env });
const saiu = new Promise((resolve) => emulador.once('exit', resolve));
console.log(
  `Emulador ${instancia.projeto} (instância ${numero}, Firestore ${instancia.emuladores.firestore.port}) para: ${comando.join(' ')}`,
);

let filho = null;
async function encerrar() {
  if (filho && filho.exitCode === null) filho.kill();
  if (emulador.exitCode === null) {
    try {
      encerrarArvore(emulador.pid);
    } catch {
      // o processo já tinha terminado
    }
  }
  await saiu;
  fs.closeSync(log);
}
for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.once(sinal, () => encerrar().then(() => process.exit(130)));
}

let codigo = 1;
try {
  await aguardarEmuladores(instancia.emuladores, op.so, { processo: emulador });
  codigo = await new Promise((resolve) => {
    filho = spawn(comando.join(' '), { cwd: RAIZ, env, stdio: 'inherit', shell: true });
    filho.once('exit', (c) => resolve(c ?? 1));
  });
} catch (erro) {
  console.error(`${erro.message} Veja ${arquivoDeLog}.`);
} finally {
  await encerrar();
}
process.exit(codigo);
