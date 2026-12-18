// Aceite da F6-T04 no emulador, com a semente anonimizada (fora do repositório): `npm run test:migracoes`.
//
// Carrega a semente (`CRODILOJA_SEMENTE_MIGRACOES`, ou `crodiloja-dados\seed\r4-20261214`), simula e aplica todas as
// migrações com `--verify` (esquema v2, contagens raiz × empresa, as vendas uma a uma contra a raiz e o checkout@1,
// invariantes), confere que rodar de novo não grava nada, roda o `audit:schema` e o `audit:invariantes` no emulador e
// desfaz a execução. Sem a semente, é pulado. Fica fora do `verify` e do CI (dados locais).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SEMENTE =
  process.env.CRODILOJA_SEMENTE_MIGRACOES ?? path.join(os.homedir(), 'crodiloja-dados', 'seed', 'r4-20261214');
const RAIZ = path.resolve(import.meta.dirname, '..', '..');
const temSemente = fs.existsSync(path.join(SEMENTE, 'manifesto.json'));

function rodar(...argumentos: string[]) {
  const r = spawnSync(process.execPath, argumentos, {
    cwd: RAIZ,
    encoding: 'utf8',
    env: process.env,
    timeout: 600_000,
  });
  const saida = `${r.stdout}${r.stderr}`;
  return { status: r.status, saida };
}
const migrar = (...a: string[]) =>
  rodar('scripts/modelo/executar.mjs', 'scripts/migrations/migrar.ts', '--empresa', 'crodiloja', ...a);
const auditar = (...a: string[]) => rodar('scripts/modelo/executar.mjs', 'scripts/audit/auditar.ts', ...a);
/** O comando terminou bem; senão, a falha mostra a saída. */
function exigirSucesso(r: { status: number | null; saida: string }) {
  if (r.status !== 0) throw new Error(`Saiu com ${r.status}:\n${r.saida}`);
}
const codigoDe = (saida: string) => /Código de confirmação: ([0-9A-F]{8})/.exec(saida)?.[1] ?? '';
const totalDe = (saida: string) => Number(/Total: (\d+) documento\(s\) a gravar/.exec(saida)?.[1] ?? -1);

describe.skipIf(!temSemente)('aceite das migrações com a semente, no emulador', () => {
  let total = 0;
  let pastaDaExecucao = '';

  it('carrega a semente', () => {
    const r = rodar('scripts/seed/carregar.mjs', '--semente', SEMENTE);
    exigirSucesso(r);
    expect(r.saida).toContain('Vendas: 197');
  });

  it('simula: nada é gravado e cada contagem raiz × empresa bate', () => {
    const r = migrar();
    console.log(r.saida);
    exigirSucesso(r);
    expect(r.saida).toContain('Simulação: nada foi gravado.');
    expect(r.saida).not.toContain('← DIFERENTE');
    total = totalDe(r.saida);
    expect(total).toBeGreaterThan(1500);
  });

  it('aplica e verifica: esquema, contagens, vendas uma a uma e invariantes', () => {
    const r = migrar('--apply', '--verify');
    console.log(r.saida);
    exigirSucesso(r);
    expect(totalDe(r.saida)).toBe(total);
    expect(r.saida).toContain('Verificação: ok.');
    expect(r.saida).toMatch(/vendas \(M012\): 197 conferidas, uma a uma, com a raiz e o checkout@1; 0 com diferença/);
    expect(r.saida).toContain('- invariantes: 0 erro(s)');
    pastaDaExecucao = /Arquivo de desfazer: (.+)[\\/]desfazer\.json/.exec(r.saida)?.[1] ?? '';
    expect(pastaDaExecucao).not.toBe('');
  });

  it('é idempotente: rodar de novo não grava nada', () => {
    const r = migrar('--verify');
    exigirSucesso(r);
    expect(totalDe(r.saida)).toBe(0);
    expect(r.saida).toContain('Verificação: ok.');
  });

  it('audit:schema e audit:invariantes no emulador, sem erro', () => {
    const esquema = auditar('schema', '--empresa', 'crodiloja');
    console.log(esquema.saida);
    exigirSucesso(esquema);
    const invariantes = auditar('invariantes', '--empresa', 'crodiloja');
    console.log(invariantes.saida);
    exigirSucesso(invariantes);
    const recalculo = auditar('recalcular', '--empresa', 'crodiloja');
    expect(recalculo.saida).toContain('0 contador(es) diferente(s)');
  });

  it('M015: aplica e verifica o arquivamento da raiz v1, é idempotente e desfaz', () => {
    const r = migrar('--migracoes', 'M015', '--apply', '--verify');
    exigirSucesso(r);
    expect(totalDe(r.saida)).toBe(1);
    expect(r.saida).toContain('Verificação: ok.');
    expect(r.saida).toContain('- invariantes: 0 erro(s)');
    const segunda = migrar('--migracoes', 'M015', '--verify');
    exigirSucesso(segunda);
    expect(totalDe(segunda.saida)).toBe(0);
    expect(segunda.saida).toContain('Verificação: ok.');
    const pastaM015 = /Arquivo de desfazer: (.+)[\\/]desfazer\.json/.exec(r.saida)?.[1] ?? '';
    expect(pastaM015).not.toBe('');
    const simDesfazer = migrar('--desfazer', pastaM015);
    exigirSucesso(simDesfazer);
    const desfeito = migrar('--desfazer', pastaM015, '--confirmar', codigoDe(simDesfazer.saida));
    exigirSucesso(desfeito);
  });

  it('desfaz a execução: simula, confirma, e a empresa volta a não existir', () => {
    const simulado = migrar('--desfazer', pastaDaExecucao);
    exigirSucesso(simulado);
    expect(simulado.saida).toMatch(/apagar \d+ \| restaurar \d+ \| mudaram depois da migração, ficam 0/);
    const r = migrar('--desfazer', pastaDaExecucao, '--confirmar', codigoDe(simulado.saida));
    console.log(r.saida);
    exigirSucesso(r);
    const depois = migrar();
    // Sistema/app já existia na raiz (R-0086): volta ao conteúdo de antes e é sobrescrito de novo.
    expect(totalDe(depois.saida)).toBe(total);
  });
});
