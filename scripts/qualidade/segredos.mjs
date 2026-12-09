// Varredura de segredos com o gitleaks (F0-T09 instala; a F8-T06 liga no pre-commit e no CI e revisa o histórico).
//
// Uso: npm run check:segredos [-- --historico]
//   sem opção: as mudanças preparadas para o commit (rode depois do `git add`) e as ainda não preparadas;
//   --historico: todos os commits.
//
// O gitleaks vem da página de versões dele, com a versão e o SHA-256 fixados aqui, e fica numa pasta
// fora do repositório e do OneDrive. A saída sai sempre com os segredos mascarados (--redact).
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exigirPastaSegura } from '../ops/lib/pastas.mjs';
import { RAIZ } from './linhaDeBase.mjs';

const VERSAO = '8.30.1';
/** Pacote e SHA-256 de cada plataforma, conferidos com o gitleaks_8.30.1_checksums.txt da versão. */
const PACOTES = {
  'win32-x64': ['windows_x64.zip', 'd29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e'],
  'win32-arm64': ['windows_arm64.zip', 'b95f5e4f5c425cedca7ee203d9afd29597e692c4924a12ed42f970537c72cc0f'],
  'linux-x64': ['linux_x64.tar.gz', '551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb'],
  'linux-arm64': ['linux_arm64.tar.gz', 'e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080'],
  'darwin-x64': ['darwin_x64.tar.gz', 'dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709'],
  'darwin-arm64': ['darwin_arm64.tar.gz', 'b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5'],
};

/** Caminho do executável do gitleaks; baixa e confere na primeira vez. */
async function gitleaks() {
  const pacote = PACOTES[/** @type {keyof typeof PACOTES} */ (`${process.platform}-${process.arch}`)];
  if (!pacote) throw new Error(`O gitleaks não tem pacote para ${process.platform}-${process.arch}.`);
  const [sufixo, sha256] = pacote;
  const base = process.env.LOCALAPPDATA || process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache');
  const pasta = exigirPastaSegura(path.join(base, 'crodiloja', 'ferramentas', `gitleaks-${VERSAO}`));
  const executavel = path.join(pasta, process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks');
  if (fs.existsSync(executavel)) return executavel;

  const nome = `gitleaks_${VERSAO}_${sufixo}`;
  const url = `https://github.com/gitleaks/gitleaks/releases/download/v${VERSAO}/${nome}`;
  console.log(`Baixando o gitleaks ${VERSAO} (${nome})…`);
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`O download do gitleaks falhou: HTTP ${resposta.status}.`);
  const bytes = Buffer.from(await resposta.arrayBuffer());
  const obtido = crypto.createHash('sha256').update(bytes).digest('hex');
  if (obtido !== sha256)
    throw new Error(`O pacote do gitleaks não confere com o SHA-256 fixado (veio ${obtido}). Nada foi instalado.`);

  // Extrai numa pasta provisória e só depois a renomeia, para nunca deixar uma instalação pela metade.
  const provisoria = `${pasta}.parcial-${process.pid}`;
  fs.mkdirSync(provisoria, { recursive: true });
  const arquivo = path.join(provisoria, nome);
  fs.writeFileSync(arquivo, bytes);
  if (sufixo.endsWith('.zip')) {
    execFileSync(
      'powershell',
      ['-NoProfile', '-Command', 'Expand-Archive -LiteralPath $env:ARQUIVO -DestinationPath $env:DESTINO -Force'],
      {
        env: { ...process.env, ARQUIVO: arquivo, DESTINO: provisoria },
        stdio: 'inherit',
      },
    );
  } else {
    execFileSync('tar', ['-xzf', arquivo, '-C', provisoria], { stdio: 'inherit' });
  }
  fs.rmSync(arquivo);
  if (process.platform !== 'win32') fs.chmodSync(path.join(provisoria, 'gitleaks'), 0o755);
  fs.renameSync(provisoria, pasta);
  return executavel;
}

const executavel = await gitleaks();
const comum = ['--config', path.join(RAIZ, '.gitleaks.toml'), '--redact', '--no-banner', '--exit-code', '1'];
const varreduras = process.argv.includes('--historico')
  ? [['todo o histórico', ['git', ...comum, RAIZ]]]
  : [
      ['mudanças preparadas para o commit', ['git', '--staged', ...comum, RAIZ]],
      ['mudanças ainda não preparadas', ['git', '--pre-commit', ...comum, RAIZ]],
    ];

let falhou = false;
for (const [titulo, argumentos] of varreduras) {
  console.log(`\ngitleaks: ${titulo}`);
  const r = spawnSync(executavel, /** @type {string[]} */ (argumentos), { cwd: RAIZ, stdio: 'inherit' });
  if (r.status !== 0) falhou = true;
}
if (falhou) {
  console.error(
    '\nO gitleaks achou possíveis segredos (mascarados acima) ou falhou. Nada deve ir para o commit assim.',
  );
  process.exitCode = 1;
}
