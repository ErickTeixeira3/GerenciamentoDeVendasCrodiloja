// `npm run audit:tudo` (F10-T03; DoD-02, DoD-03, DoD-06, DoD-09, DoD-11..DoD-16, DoD-20, DoD-21, DoD-25..DoD-28).
//
// Executa a auditoria completa do repositório e dos dados (schema, invariantes, recálculo de contadores/resumos,
// verify com cobertura/dependências/caminhos/tamanho/estilos/bundle/axe, knip, registro, gitleaks no histórico,
// regras do Firestore com 100% de cobertura, integração e, opcionalmente, E2E).
//
// Uso:
//   npm run audit:tudo -- [--backup <pasta>] [--empresa <id>] [--com-e2e] [--pular-dados]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pastaDosBackups, RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';

const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function resolverNpm() {
  const cli = process.env.npm_execpath;
  if (cli && fs.existsSync(cli)) return { executavel: process.execPath, prefixo: [cli] };
  const local = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  if (fs.existsSync(local)) return { executavel: process.execPath, prefixo: [local] };
  return { executavel: NPM, prefixo: [] };
}

function instanteDoBackup(pasta) {
  const resumo = path.join(pasta, 'summary.json');
  if (fs.existsSync(resumo)) {
    try {
      const dados = JSON.parse(fs.readFileSync(resumo, 'utf8'));
      const ms = Date.parse(String(dados?.fim ?? dados?.inicio ?? ''));
      if (!Number.isNaN(ms)) return ms;
    } catch {
      // Cai para a data de modificação do manifesto.
    }
  }
  return fs.statSync(path.join(pasta, 'manifesto.json')).mtimeMs;
}

/** Localiza o backup de produção mais recente (com `manifesto.json`) na pasta padrão fora do repositório. */
export function backupMaisRecente(pastaBase = pastaDosBackups()) {
  if (!fs.existsSync(pastaBase)) return null;
  const candidatos = fs
    .readdirSync(pastaBase, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(pastaBase, d.name, 'manifesto.json')))
    .map((d) => {
      const caminho = path.join(pastaBase, d.name);
      return { nome: d.name, caminho, instante: instanteDoBackup(caminho) };
    })
    .sort((a, b) => b.instante - a.instante || b.nome.localeCompare(a.nome));
  return candidatos[0]?.caminho ?? null;
}

/**
 * Monta a lista de passos da auditoria final (função pura, testável sem rede nem subprocessos).
 * @param {{ backup: string | null, empresa?: string, comE2e?: boolean, pularDados?: boolean }} op
 */
export function montarPassosDaAuditoria(op) {
  /** @type {{ nome: string, comando: string, args: string[] }[]} */
  const passos = [];
  const argsDados = [...(op.backup ? ['--backup', op.backup] : []), ...(op.empresa ? ['--empresa', op.empresa] : [])];
  if (!op.pularDados && op.backup) {
    passos.push(
      { nome: 'audit:schema (DoD-02)', comando: NPM, args: ['run', 'audit:schema', '--', ...argsDados] },
      {
        nome: 'audit:invariantes (DoD-03, DoD-28)',
        comando: NPM,
        args: ['run', 'audit:invariantes', '--', ...argsDados],
      },
      { nome: 'audit:recalcular (DoD-28)', comando: NPM, args: ['run', 'audit:recalcular', '--', ...argsDados] },
    );
  }
  passos.push(
    {
      nome: 'verify (lint, format, tsc, cobertura, deps, caminhos, tamanho, estilos, build, bundle)',
      comando: NPM,
      args: ['run', 'verify'],
    },
    { nome: 'knip (DoD-14)', comando: NPM, args: ['run', 'knip'] },
    { nome: 'check:registro (DoD-21)', comando: NPM, args: ['run', 'check:registro'] },
    { nome: 'check:segredos --historico (DoD-09)', comando: NPM, args: ['run', 'check:segredos', '--', '--historico'] },
    { nome: 'test:rules (DoD-06, DoD-25, DoD-28)', comando: NPM, args: ['run', 'test:rules'] },
    { nome: 'test:integracao (DoD-15)', comando: NPM, args: ['run', 'test:integracao'] },
  );
  if (op.comE2e) {
    passos.push({ nome: 'test:e2e (DoD-01, DoD-15, DoD-18, DoD-20, DoD-25)', comando: NPM, args: ['run', 'test:e2e'] });
  }
  return passos;
}

function executar(argumentos) {
  const { values: op } = parseArgs({
    args: argumentos,
    options: {
      backup: { type: 'string' },
      empresa: { type: 'string' },
      'com-e2e': { type: 'boolean', default: false },
      'pular-dados': { type: 'boolean', default: false },
    },
  });
  const backup = op['pular-dados'] ? null : (op.backup ?? backupMaisRecente());
  if (!op['pular-dados'] && !backup) {
    console.warn(
      'Aviso: nenhum backup local encontrado; audit:schema/invariantes/recalcular serão pulados (informe --backup <pasta>).',
    );
  } else if (backup) {
    console.log(`Auditoria de dados sobre backup local (somente leitura): ${backup}`);
  }
  const passos = montarPassosDaAuditoria({
    backup,
    empresa: op.empresa,
    comE2e: op['com-e2e'],
    pularDados: op['pular-dados'],
  });
  const npm = resolverNpm();
  /** @type {{ nome: string, ok: boolean, segundos: string }[]} */
  const resultados = [];
  for (const passo of passos) {
    console.log(`\n==================== ${passo.nome} ====================`);
    const inicio = Date.now();
    const r = spawnSync(npm.executavel, [...npm.prefixo, ...passo.args], {
      cwd: RAIZ_DO_REPOSITORIO,
      stdio: 'inherit',
      shell: false,
    });
    const segundos = ((Date.now() - inicio) / 1000).toFixed(1);
    const ok = r.status === 0;
    resultados.push({ nome: passo.nome, ok, segundos });
    if (!ok) {
      console.error(`FALHOU: ${passo.nome} (${segundos}s)`);
    }
  }
  console.log('\n==================== RESUMO audit:tudo ====================');
  for (const r of resultados) {
    console.log(`[${r.ok ? 'OK' : 'FALHA'}] ${r.nome} (${r.segundos}s)`);
  }
  const falhas = resultados.filter((r) => !r.ok).length;
  console.log(`\nTotal: ${resultados.length - falhas}/${resultados.length} aprovados.`);
  return falhas ? 1 : 0;
}

const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (ehPrincipal) process.exitCode = executar(process.argv.slice(2));
