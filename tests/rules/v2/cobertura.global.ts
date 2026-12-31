// Cobertura das regras v2 (F6-T06.b; DoD-06, DoD-25, DoD-28): cada arquivo de teste usa um projeto próprio no
// emulador e, no fim, salva quais expressões das regras foram avaliadas (`encerrarAmbiente`). Aqui, depois de todos
// os arquivos, as coberturas se juntam e o relatório mostra a porcentagem e as linhas com expressões nunca avaliadas.
// Desde a F15-T05.e (AF-72), a rodada completa falha abaixo de 100%; com qualquer opção a mais (`-- <arquivo>`,
// `-- -t <nome>`), que pode deixar regras de fora, só mostra o relatório. `CRODILOJA_REGRAS_COBERTURA_MINIMA` (de 0 a
// 100) troca o mínimo.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/** Pasta da cobertura (fora do repositório): um resumo por arquivo de teste. */
export const PASTA_DA_COBERTURA = path.join(tmpdir(), 'crodiloja-regras-v2-cobertura');
const PASTA = PASTA_DA_COBERTURA;

interface NoDaCobertura {
  readonly sourcePosition?: { readonly line: number; readonly currentOffset: number; readonly endOffset: number };
  readonly values?: readonly { readonly count?: number }[];
  readonly children?: readonly NoDaCobertura[];
}

/** Cada expressão do relatório do emulador (`início-fim` no texto das regras) e se foi avaliada. */
export function resumirCobertura(relatorio: { readonly report?: readonly NoDaCobertura[] }): Record<string, boolean> {
  const saida: Record<string, boolean> = {};
  const andar = (n: NoDaCobertura) => {
    const pos = n.sourcePosition;
    if (pos) {
      const chave = `${pos.currentOffset}-${pos.endOffset}`;
      saida[chave] = (saida[chave] ?? false) || (n.values ?? []).some((v) => (v.count ?? 0) > 0);
    }
    for (const filho of n.children ?? []) andar(filho);
  };
  for (const n of relatorio.report ?? []) andar(n);
  return saida;
}

/** O que o `npm run test:rules` passa ao Vitest depois do `run`; com qualquer coisa a mais, a rodada pode ser parcial. */
const RODADA_COMPLETA = '--config vitest.rules.config.ts';

/** A cobertura mínima: 100% na rodada completa e 0 na parcial, ou a da variável de ambiente. */
export function coberturaMinima(argumentos: readonly string[], variavel: string | undefined): number {
  if (variavel) return Number(variavel);
  const run = argumentos.lastIndexOf('run');
  return run >= 0 && argumentos.slice(run + 1).join(' ') !== RODADA_COMPLETA ? 0 : 100;
}

export function setup(): void {
  rmSync(PASTA, { recursive: true, force: true });
  mkdirSync(PASTA, { recursive: true });
}

export function teardown(): void {
  if (!existsSync(PASTA)) return;
  const arquivos = readdirSync(PASTA).filter((a) => a.endsWith('.json'));
  if (arquivos.length === 0) return;
  const avaliadas = new Map<string, boolean>();
  for (const arquivo of arquivos) {
    const resumo = JSON.parse(readFileSync(path.join(PASTA, arquivo), 'utf8')) as Record<string, boolean>;
    for (const [chave, sim] of Object.entries(resumo)) avaliadas.set(chave, (avaliadas.get(chave) ?? false) || sim);
  }
  const regras = readFileSync('firestore.rules', 'utf8');
  const linhaDe = (offset: number) => regras.slice(0, offset).split('\n').length;
  const faltam = [...avaliadas].filter(([, sim]) => !sim).map(([chave]) => Number(chave.split('-')[0]));
  const linhas = [...new Set(faltam.map(linhaDe))].sort((a, b) => a - b);
  const total = avaliadas.size;
  const porcentagem = total === 0 ? 100 : (100 * (total - faltam.length)) / total;
  const texto = regras.split('\n');
  const minimo = coberturaMinima(process.argv, process.env['CRODILOJA_REGRAS_COBERTURA_MINIMA']);
  console.info(
    `\nCobertura das regras v2 (${arquivos.length} arquivo(s) de teste; mínimo de ${minimo}%): ` +
      `${porcentagem.toFixed(1)}% das ${total} expressões; ${linhas.length} linha(s) com expressão nunca avaliada:\n` +
      linhas.map((l) => `  L${l}: ${(texto[l - 1] ?? '').trim().slice(0, 120)}`).join('\n'),
  );
  if (porcentagem < minimo) {
    throw new Error(`cobertura das regras v2 ${porcentagem.toFixed(1)}% abaixo do mínimo de ${minimo}%`);
  }
}
