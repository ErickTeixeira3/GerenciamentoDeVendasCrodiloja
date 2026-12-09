// Portas, projeto e processos do emulador (F0-T05 e F0-T09). As portas padrão vêm do `firebase.json`, a fonte única.
// Para vários agentes rodarem emuladores ao mesmo tempo (AGENTS.md §9), cada um usa:
// - CRODILOJA_EMU_INSTANCIA: de 0 a 9; soma 10 vezes o número a todas as portas (1 → Firestore em 8190).
//   Nenhuma diferença entre as portas padrão é múltiplo de 10 abaixo de 100, então as instâncias não colidem;
// - CRODILOJA_EMU_PROJETO: um projeto `demo-…` próprio (padrão: demo-crodiloja).
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PROJETO_PADRAO = 'demo-crodiloja';

/**
 * @typedef {{ host: string, port: number, websocketPort?: number, enabled?: boolean }} Emulador
 * @typedef {{ firestore: Emulador, auth: Emulador, ui: Emulador, hub: Emulador, logging: Emulador, singleProjectMode?: boolean }} Emuladores
 * @typedef {{ projeto: string, deslocamento: number, emuladores: Emuladores }} ConfiguracaoDoEmulador
 */

/**
 * Configuração dos emuladores no `firebase.json`.
 * @returns {Emuladores}
 */
export function emuladoresDoFirebaseJson(raiz = RAIZ) {
  return JSON.parse(fs.readFileSync(path.join(raiz, 'firebase.json'), 'utf8')).emulators;
}

/**
 * Devolve o projeto, o deslocamento e os emuladores com as portas já deslocadas.
 * @param {Record<string, string | undefined>} env
 * @param {Emuladores} emuladores
 * @returns {ConfiguracaoDoEmulador}
 */
export function configuracaoDoEmulador(env = process.env, emuladores = emuladoresDoFirebaseJson()) {
  const instancia = Number(env.CRODILOJA_EMU_INSTANCIA ?? 0);
  if (!Number.isInteger(instancia) || instancia < 0 || instancia > 9) {
    throw new Error('CRODILOJA_EMU_INSTANCIA precisa ser um inteiro de 0 a 9.');
  }
  const deslocamento = instancia * 10;
  const projeto = env.CRODILOJA_EMU_PROJETO ?? PROJETO_PADRAO;
  if (!/^demo-[a-z0-9-]+$/.test(projeto)) {
    throw new Error(
      `CRODILOJA_EMU_PROJETO precisa ser "demo-" seguido de letras minúsculas, números ou hífens, e veio "${projeto}".`,
    );
  }
  const deslocados = /** @type {any} */ ({});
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

/**
 * Portas que os emuladores abrem (a interface desligada não conta).
 * @param {Emuladores} emuladores
 * @returns {number[]}
 */
export function portasDe(emuladores) {
  const portas = [];
  for (const valor of Object.values(emuladores)) {
    if (!valor || typeof valor !== 'object' || valor.enabled === false) continue;
    for (const campo of ['port', 'websocketPort']) if (typeof valor[campo] === 'number') portas.push(valor[campo]);
  }
  return portas;
}

/** Pasta própria de cada instância do emulador, fora do repositório (configuração, logs e PID). */
function pastaDaInstancia(projeto, deslocamento) {
  const pasta = path.join(os.tmpdir(), 'crodiloja-emu', `${projeto}-${deslocamento}`);
  fs.mkdirSync(pasta, { recursive: true });
  return pasta;
}

/** Projeto, portas e pasta da instância indicada pelas variáveis, sem gravar nada. */
export function instanciaDe(env = process.env, { semInterface = false } = {}) {
  const { projeto, deslocamento, emuladores } = configuracaoDoEmulador(env);
  if (semInterface && emuladores.ui) emuladores.ui = { ...emuladores.ui, enabled: false };
  return { projeto, deslocamento, emuladores, pasta: pastaDaInstancia(projeto, deslocamento) };
}

/** Grava o `firebase.json` da instância, com o caminho absoluto das regras e as portas deslocadas. */
function gravarConfiguracao(instancia) {
  const firebaseJson = JSON.parse(fs.readFileSync(path.join(RAIZ, 'firebase.json'), 'utf8'));
  const configuracao = {
    firestore: { rules: path.join(RAIZ, firebaseJson.firestore.rules) },
    emulators: instancia.emuladores,
  };
  if (firebaseJson.firestore.indexes) configuracao.firestore.indexes = path.join(RAIZ, firebaseJson.firestore.indexes);
  const arquivo = path.join(instancia.pasta, 'firebase.json');
  fs.writeFileSync(arquivo, JSON.stringify(configuracao, null, 2));
  return arquivo;
}

/** Caminho do firebase-tools do projeto, o mesmo para todos os comandos dos emuladores. */
export const FIREBASE_TOOLS = path.join(RAIZ, 'node_modules', 'firebase-tools', 'lib', 'bin', 'firebase.js');

/**
 * Inicia o firebase-tools do projeto com os emuladores pedidos, na pasta da instância, e grava o PID.
 * `extras` são argumentos a mais do `emulators:start`, como `--import <pasta>`.
 * @param {string[]} [extras]
 */
export function iniciarEmuladores(instancia, so, opcoesDoSpawn = {}, extras = []) {
  const arquivo = gravarConfiguracao(instancia);
  const processo = spawn(
    process.execPath,
    [FIREBASE_TOOLS, 'emulators:start', '--only', so, '--project', instancia.projeto, '--config', arquivo, ...extras],
    { cwd: instancia.pasta, ...opcoesDoSpawn },
  );
  const arquivoDoPid = path.join(instancia.pasta, 'pid');
  fs.writeFileSync(arquivoDoPid, String(processo.pid));
  processo.on('exit', () => fs.rmSync(arquivoDoPid, { force: true }));
  return processo;
}

/** Linha de comando de um processo, ou `null` se ele não existir. */
function linhaDeComando(pid) {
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

/**
 * Encerra a árvore de processos de um PID gravado pela instância. No Windows, é à força
 * (`taskkill /T /F`): o emulador não exporta dados ao sair. Nunca procura processos por nome.
 */
export function encerrarArvore(pid) {
  if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
  else process.kill(pid, 'SIGINT');
}

/** A porta está livre em 127.0.0.1? */
export function portaLivre(porta) {
  return new Promise((resolve) => {
    const servidor = net.createServer();
    servidor.once('error', () => resolve(false));
    servidor.listen(porta, '127.0.0.1', () => servidor.close(() => resolve(true)));
  });
}

/**
 * Espera o Firestore (e o Auth, se pedido) responder. Falha se o processo terminar antes ou se o tempo acabar.
 * @param {Record<string, { host: string, port: number }>} emuladores
 * @param {string} so emuladores separados por vírgula, como no `--only`
 * @param {{ processo?: import('node:events').EventEmitter, tempoMaximoMs?: number }} [opcoes]
 * @returns {Promise<void>}
 */
export async function aguardarEmuladores(emuladores, so, { processo, tempoMaximoMs = 90_000 } = {}) {
  const alvos = so.split(',').map((nome) => emuladores[nome.trim()]);
  let terminou = null;
  processo?.once('exit', (codigo) => (terminou = codigo ?? 'sinal'));
  const limite = Date.now() + tempoMaximoMs;
  while (Date.now() < limite) {
    if (terminou !== null) throw new Error(`O emulador terminou antes de ficar pronto (código ${terminou}).`);
    const respostas = await Promise.all(
      alvos.map((alvo) =>
        fetch(`http://${alvo.host}:${alvo.port}/`, { signal: AbortSignal.timeout(1000) }).then(
          () => true,
          () => false,
        ),
      ),
    );
    if (respostas.every(Boolean)) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`O emulador não ficou pronto em ${tempoMaximoMs / 1000} s.`);
}
