// `npm run audit:tudo` (F10-T03; DoD-02, DoD-03, DoD-06, DoD-09, DoD-11..DoD-16, DoD-20, DoD-21, DoD-25..DoD-28).
//
// Executa a auditoria completa do repositório e dos dados (schema, invariantes, recálculo de contadores/resumos,
// verify com cobertura/dependências/caminhos/tamanho/estilos/bundle/axe, knip, registro, gitleaks no histórico,
// regras do Firestore com 100% de cobertura, integração e, opcionalmente, E2E).
//
// Uso:
//   npm run audit:tudo -- [--backup <pasta>] [--empresa <id>] [--com-e2e] [--sem-dados]
//
// Sem `--backup`, audita os dados do backup mais recente que tenha todos os documentos (completo ou incremental). Sem
// nenhum backup, falha antes de começar: só pula os dados com `--sem-dados` explícito (F15-T02, AF-36).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { backupMaisRecente } from '../ops/lib/backup-local.mjs';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';

const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function resolverNpm() {
  const cli = process.env.npm_execpath;
  if (cli && fs.existsSync(cli)) return { executavel: process.execPath, prefixo: [cli] };
  const local = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  if (fs.existsSync(local)) return { executavel: process.execPath, prefixo: [local] };
  return { executavel: NPM, prefixo: [] };
}

/**
 * Monta a lista de passos da auditoria final (função pura, testável sem rede nem subprocessos).
 * @param {{ backup: string | null, empresa?: string, comE2e?: boolean }} op `backup: null` pula os dados
 */
export function montarPassosDaAuditoria(op) {
  /** @type {{ nome: string, comando: string, args: string[] }[]} */
  const passos = [];
  if (op.backup) {
    const argsDados = ['--backup', op.backup, ...(op.empresa ? ['--empresa', op.empresa] : [])];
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
      'sem-dados': { type: 'boolean', default: false },
    },
  });
  if (op['sem-dados'] && op.backup) {
    console.error('Use --backup ou --sem-dados, um dos dois.');
    return 1;
  }
  const backup = op['sem-dados'] ? null : (op.backup ?? backupMaisRecente());
  if (!op['sem-dados'] && !backup) {
    console.error(
      'Nenhum backup com todos os documentos: os dados não seriam auditados. Faça um (npm run backup:prod), informe --backup <pasta> ou use --sem-dados para auditar só o repositório.',
    );
    return 1;
  }
  console.log(
    backup
      ? `Auditoria de dados sobre backup local (somente leitura): ${backup}`
      : 'Sem auditoria de dados (--sem-dados): só o repositório.',
  );
  const passos = montarPassosDaAuditoria({
    backup,
    empresa: op.empresa,
    comE2e: op['com-e2e'],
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
  console.log(
    `\nTotal: ${resultados.length - falhas}/${resultados.length} aprovados.${backup ? '' : ' Os dados não foram auditados (--sem-dados).'}`,
  );
  return falhas ? 1 : 0;
}

const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (ehPrincipal) process.exitCode = executar(process.argv.slice(2));
