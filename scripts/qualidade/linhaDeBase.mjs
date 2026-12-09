// Linha de base das verificações do `verify` (F0-T09).
//
// O código antigo fica numa lista de exceções que só diminui e fica vazia na F5-T08. Uma contagem acima
// da linha de base falha. Uma abaixo também falha, até a linha de base ser atualizada (`--atualizar`) no
// mesmo commit, para que a folga não seja reaproveitada depois.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Arquivos do repositório (versionados e novos não ignorados), com caminho relativo e barras normais. */
export function arquivosDoRepositorio() {
  const saida = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: RAIZ,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const arquivos = new Set(saida.split('\0').filter(Boolean));
  return [...arquivos].filter((arquivo) => fs.existsSync(path.join(RAIZ, arquivo))).sort();
}

/** Grava as contagens maiores que zero, em ordem, no formato que o Prettier mantém. */
function gravar(/** @type {string} */ caminho, /** @type {Record<string, number>} */ contagens) {
  const ordenadas = Object.keys(contagens)
    .filter((chave) => (contagens[chave] ?? 0) > 0)
    .sort()
    .map((chave) => [chave, contagens[chave]]);
  fs.writeFileSync(caminho, `${JSON.stringify(Object.fromEntries(ordenadas), null, 2)}\n`);
}

/**
 * Compara as contagens atuais com a linha de base gravada em `arquivo` e devolve o código de saída.
 * `--criar` grava a primeira linha de base e recusa se ela já existir; `--atualizar` só a diminui.
 * @param {{
 *   titulo: string,
 *   arquivo: string,
 *   comando: string,
 *   atuais: Record<string, number>,
 *   argumentos: string[],
 *   detalhar?: (chave: string) => string[],
 * }} p
 * @returns {0 | 1}
 */
export function conferirLinhaDeBase({ titulo, arquivo, comando, atuais, argumentos, detalhar = () => [] }) {
  const caminho = path.resolve(RAIZ, arquivo);
  const atualizar = argumentos.includes('--atualizar');
  if (argumentos.includes('--criar')) {
    if (fs.existsSync(caminho)) {
      console.error(`${titulo}: ${arquivo} já existe. Use --atualizar, que só diminui a linha de base.`);
      return 1;
    }
    gravar(caminho, atuais);
    const total = Object.values(atuais).reduce((soma, n) => soma + n, 0);
    console.log(`${titulo}: linha de base criada (${arquivo}), com ${total} no total.`);
    return 0;
  }
  if (!fs.existsSync(caminho)) {
    console.error(`${titulo}: falta a linha de base ${arquivo}.`);
    return 1;
  }
  /** @type {Record<string, number>} */
  const base = JSON.parse(fs.readFileSync(caminho, 'utf8'));
  const chaves = [...new Set([...Object.keys(base), ...Object.keys(atuais)])].sort();
  const valor = (/** @type {Record<string, number>} */ contagens, /** @type {string} */ chave) => contagens[chave] ?? 0;
  const piores = chaves.filter((chave) => valor(atuais, chave) > valor(base, chave));
  const melhores = chaves.filter((chave) => valor(atuais, chave) < valor(base, chave));
  const linha = (/** @type {string} */ chave) => `  - ${chave}: ${valor(base, chave)} → ${valor(atuais, chave)}`;

  if (piores.length) {
    const linhas = piores.flatMap((chave) => [linha(chave), ...detalhar(chave).map((d) => `      ${d}`)]);
    console.error(`${titulo}: passou da linha de base (${arquivo}) em:\n${linhas.join('\n')}`);
    console.error('Corrija o código: a linha de base nunca aumenta.');
    return 1;
  }
  if (melhores.length && !atualizar) {
    console.error(`${titulo}: ficou abaixo da linha de base (${arquivo}) em:\n${melhores.map(linha).join('\n')}`);
    console.error(`A linha de base só diminui: rode "${comando} -- --atualizar" e inclua ${arquivo} no mesmo commit.`);
    return 1;
  }
  if (melhores.length) {
    gravar(caminho, atuais);
    console.log(`${titulo}: linha de base atualizada (${arquivo}):\n${melhores.map(linha).join('\n')}`);
    return 0;
  }
  const total = Object.values(base).reduce((soma, n) => soma + n, 0);
  console.log(`${titulo}: ok (${total} na linha de base, nada acima dela).`);
  return 0;
}
