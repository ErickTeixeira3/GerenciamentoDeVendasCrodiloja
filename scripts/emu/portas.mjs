// Portas e projeto do emulador (F0-T05). As portas padrão vêm do `firebase.json`, a fonte única.
// Para vários agentes rodarem emuladores ao mesmo tempo (AGENTS.md §9), cada um usa:
// - CRODILOJA_EMU_INSTANCIA: de 0 a 9; soma 10 vezes o número a todas as portas (1 → Firestore em 8190).
//   Nenhuma diferença entre as portas padrão é múltiplo de 10 abaixo de 100, então as instâncias não colidem;
// - CRODILOJA_EMU_PROJETO: um projeto `demo-…` próprio (padrão: demo-crodiloja).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PROJETO_PADRAO = 'demo-crodiloja';

/** Configuração dos emuladores no `firebase.json`. */
export function emuladoresDoFirebaseJson(raiz = RAIZ) {
  return JSON.parse(fs.readFileSync(path.join(raiz, 'firebase.json'), 'utf8')).emulators;
}

/** Devolve o projeto, o deslocamento e os emuladores com as portas já deslocadas. */
export function configuracaoDoEmulador(env = process.env, emuladores = emuladoresDoFirebaseJson()) {
  const instancia = Number(env.CRODILOJA_EMU_INSTANCIA ?? 0);
  if (!Number.isInteger(instancia) || instancia < 0 || instancia > 9) {
    throw new Error('CRODILOJA_EMU_INSTANCIA precisa ser um inteiro de 0 a 9.');
  }
  const deslocamento = instancia * 10;
  const projeto = env.CRODILOJA_EMU_PROJETO ?? PROJETO_PADRAO;
  if (!/^demo-[a-z0-9-]+$/.test(projeto)) {
    throw new Error(`CRODILOJA_EMU_PROJETO precisa ser "demo-" seguido de letras minúsculas, números ou hífens, e veio "${projeto}".`);
  }
  const deslocados = {};
  for (const [nome, valor] of Object.entries(emuladores)) {
    if (valor && typeof valor === 'object') {
      deslocados[nome] = { ...valor };
      for (const campo of ['port', 'websocketPort']) {
        if (typeof valor[campo] === 'number') deslocados[nome][campo] = valor[campo] + deslocamento;
      }
    } else {
      deslocados[nome] = valor;
    }
  }
  return { projeto, deslocamento, emuladores: deslocados };
}

/** Pasta própria de cada instância do emulador, fora do repositório (configuração, logs e PID). */
export function pastaDaInstancia(projeto, deslocamento) {
  const pasta = path.join(os.tmpdir(), 'crodiloja-emu', `${projeto}-${deslocamento}`);
  fs.mkdirSync(pasta, { recursive: true });
  return pasta;
}

/** Linha de comando de um processo, ou `null` se ele não existir. */
export function linhaDeComando(pid) {
  try {
    if (process.platform === 'win32') {
      const saida = execFileSync(
        'powershell',
        ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter "ProcessId=${Number(pid)}").CommandLine`],
        { encoding: 'utf8' },
      ).trim();
      return saida || null;
    }
    return execFileSync('ps', ['-o', 'command=', '-p', String(Number(pid))], { encoding: 'utf8' }).trim() || null;
  } catch {
    return null;
  }
}

/** PID registrado da instância, só se o processo existir e for mesmo o emulador desta pasta. */
export function pidDaInstancia(pasta) {
  const arquivo = path.join(pasta, 'pid');
  if (!fs.existsSync(arquivo)) return null;
  const pid = Number(fs.readFileSync(arquivo, 'utf8'));
  const comando = Number.isInteger(pid) && pid > 0 ? linhaDeComando(pid) : null;
  if (comando && comando.includes(path.join(pasta, 'firebase.json'))) return pid;
  fs.rmSync(arquivo, { force: true }); // registro antigo: o processo acabou ou o PID é de outro programa
  return null;
}
