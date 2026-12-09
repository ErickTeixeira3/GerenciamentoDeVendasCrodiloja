// check:registro (F0-T10, DoD-21). Uso: npm run check:registro [-- --desde <commit>]
//
// Confere a estrutura do docs/refatoracao/REGISTRO.md e as mensagens dos commits (sem os merges) desde o
// baseline `e08771e` (exclusive), o último commit anterior ao REGISTRO. As regras estão em
// conferirRegistro.mjs. A branch vem de GITHUB_HEAD_REF ou GITHUB_REF_NAME, no CI, ou do git.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { problemasDoRegistro, problemasDosCommits } from './conferirRegistro.mjs';
import { RAIZ } from './linhaDeBase.mjs';

const BASELINE = 'e08771e';
const { values: op } = parseArgs({ options: { desde: { type: 'string', default: BASELINE } } });
const git = (/** @type {string[]} */ args) => execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8' }).trim();

const texto = fs.readFileSync(path.join(RAIZ, 'docs', 'refatoracao', 'REGISTRO.md'), 'utf8');
const { problemas, entradas } = problemasDoRegistro(texto);
const commits = git(['log', '--no-merges', '--format=%H%x09%s', `${op.desde}..HEAD`])
  .split('\n')
  .filter(Boolean)
  .map((linha) => {
    const [hash = '', ...resto] = linha.split('\t');
    return { hash, assunto: resto.join('\t') };
  });
const branch = process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || git(['rev-parse', '--abbrev-ref', 'HEAD']);
problemas.push(...problemasDosCommits(commits, entradas, branch));

if (problemas.length) {
  console.error(`Registro: ${problemas.length} problema(s).`);
  for (const p of problemas) console.error(`  - ${p}`);
  process.exitCode = 1;
} else {
  console.log(
    `Registro: ok (${entradas.size} entradas e ${commits.length} commits desde ${op.desde}, branch ${branch}).`,
  );
}
