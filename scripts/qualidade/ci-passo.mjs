// Passo do CI (F0-T10): roda o comando e, se falhar, publica o começo e o fim da saída como anotação de erro.
// O log dos jobs do GitHub Actions exige login, mas as anotações do check-run são públicas.
// Uso: node scripts/qualidade/ci-passo.mjs <comando> [argumentos…]   (só módulos do Node: roda antes do npm ci)
import { spawn } from 'node:child_process';

const [comando, ...argumentos] = process.argv.slice(2);
if (!comando) {
  console.error('Uso: node scripts/qualidade/ci-passo.mjs <comando> [argumentos…]');
  process.exit(1);
}
const linhas = [];
const guardar = (/** @type {Buffer} */ pedaco) => {
  process.stdout.write(pedaco);
  linhas.push(...pedaco.toString('utf8').split('\n'));
  if (linhas.length > 4000) linhas.splice(20, linhas.length - 4000);
};
const filho = spawn(comando, argumentos, { shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
filho.stdout.on('data', guardar);
filho.stderr.on('data', guardar);
filho.on('close', (codigo) => {
  if (codigo !== 0) {
    const todas = linhas.map((l) => l.trimEnd()).filter(Boolean);
    // O começo traz o motivo (por exemplo, o erro do npm antes da ajuda do comando) e o fim, o resumo.
    const fim = (todas.length > 50 ? [...todas.slice(0, 20), '…', ...todas.slice(-30)] : todas).join('\n');
    const escapar = (/** @type {string} */ s) =>
      s.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
    console.log(
      `::error title=${escapar(`${comando} ${argumentos.join(' ')} falhou (código ${codigo})`)}::${escapar(fim)}`,
    );
  }
  process.exit(codigo ?? 1);
});
