// Lint com linha de base (F0-T09, DoD-14). Uso: npm run lint:base [-- --atualizar | --criar]
//
// Erro do oxlint nunca entra na linha de base. Os avisos de cada arquivo e regra não podem passar dela, e
// código novo entra sem aviso nenhum. A meta da DoD-14 é 0 erros e 0 avisos.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { conferirLinhaDeBase, RAIZ } from './linhaDeBase.mjs';

const OXLINT = path.join(RAIZ, 'node_modules', 'oxlint', 'bin', 'oxlint');
const r = spawnSync(process.execPath, [OXLINT, '--format', 'json'], {
  cwd: RAIZ,
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
});
/** @type {{ diagnostics: Array<{ code: string, severity: string, message: string, filename: string, labels?: Array<{ span: { line: number } }> }> }} */
let relatorio;
try {
  relatorio = JSON.parse(r.stdout);
} catch {
  console.error(`O oxlint não gerou o relatório (código ${r.status}).\n${r.stderr}`);
  process.exit(1);
}

const chave = (/** @type {{ filename: string, code: string }} */ d) => `${d.filename} :: ${d.code}`;
const ondeEstao = (/** @type {typeof relatorio.diagnostics} */ lista) =>
  lista.map((d) => `linha ${d.labels?.[0]?.span.line ?? '?'}: ${d.message}`);

const erros = relatorio.diagnostics.filter((d) => d.severity === 'error');
if (erros.length) {
  console.error(`Lint: ${erros.length} erro(s). Erro nunca entra na linha de base:`);
  for (const d of erros) console.error(`  - ${chave(d)}, ${ondeEstao([d])[0]}`);
  process.exit(1);
}

/** @type {Record<string, number>} */
const atuais = {};
for (const d of relatorio.diagnostics) atuais[chave(d)] = (atuais[chave(d)] ?? 0) + 1;

process.exitCode = conferirLinhaDeBase({
  titulo: 'Lint',
  arquivo: 'scripts/qualidade/linha-de-base-lint.json',
  comando: 'npm run lint:base',
  atuais,
  argumentos: process.argv.slice(2),
  detalhar: (k) => ondeEstao(relatorio.diagnostics.filter((d) => chave(d) === k)),
});
