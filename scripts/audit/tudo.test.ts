import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { criarBackupSintetico } from '../../tests/suporte/backupSintetico';
import { apagarPastaTemporaria, pastaTemporaria } from '../../tests/suporte/pastaTemporaria';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { montarPassosDaAuditoria } from './tudo.mjs';

describe('audit:tudo (F10-T03)', () => {
  it('monta todos os passos com backup, empresa e E2E opcional', () => {
    const passos = montarPassosDaAuditoria({
      backup: '/backups/2026-12-18',
      empresa: 'crodiloja',
      comE2e: true,
    });
    const nomes = passos.map((p: { nome: string }) => p.nome);
    expect(nomes).toEqual([
      'audit:schema (DoD-02)',
      'audit:invariantes (DoD-03, DoD-28)',
      'audit:recalcular (DoD-28)',
      'verify (lint, format, tsc, cobertura, deps, caminhos, tamanho, estilos, build, bundle)',
      'knip (DoD-14)',
      'check:registro (DoD-21)',
      'check:segredos --historico (DoD-09)',
      'test:rules (DoD-06, DoD-25, DoD-28)',
      'test:integracao (DoD-15)',
      'test:e2e (DoD-01, DoD-15, DoD-18, DoD-20, DoD-25)',
    ]);
    expect(passos[0].args).toContain('--backup');
    expect(passos[0].args).toContain('crodiloja');
  });

  it('sem backup (só com --sem-dados), pula os passos de dados e mantém os do repositório', () => {
    const passos = montarPassosDaAuditoria({ backup: null, comE2e: false });
    expect(passos.map((p: { nome: string }) => p.nome)).not.toContain('audit:schema (DoD-02)');
    expect(passos.map((p: { nome: string }) => p.nome)).toContain('knip (DoD-14)');
  });

  it('carrega como módulo ESM nativo no Node sem erros de importação', () => {
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./scripts/audit/tudo.mjs');"], {
      cwd: RAIZ_DO_REPOSITORIO,
      encoding: 'utf8',
    });
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });
});

// O script de verdade, com a pasta de backups trocada por uma temporária. Nenhum caso chega a rodar um passo.
describe('audit:tudo sem backup (F15-T02, AF-36)', () => {
  let pasta = '';
  beforeEach(() => {
    pasta = pastaTemporaria();
  });
  afterEach(() => apagarPastaTemporaria(pasta));
  const auditarTudo = (...argumentos: string[]) => {
    const r = spawnSync(process.execPath, ['scripts/audit/tudo.mjs', ...argumentos], {
      cwd: RAIZ_DO_REPOSITORIO,
      encoding: 'utf8',
      env: { ...process.env, CRODILOJA_BACKUPS: pasta },
      timeout: 30_000,
    });
    return { status: r.status, saida: `${r.stdout}${r.stderr}` };
  };

  it('falha antes de rodar qualquer passo, em vez de terminar com sucesso sem auditar os dados', () => {
    const r = auditarTudo();
    expect(r.saida).toContain('os dados não seriam auditados');
    expect(r.saida).not.toContain('====');
    expect(r.status).toBe(1);
  });

  it('um backup de uma empresa só não basta', () => {
    criarBackupSintetico(path.join(pasta, 'parcial'), { projeto: 'crodiloja-599eb', empresa: 'crodiloja' });
    expect(auditarTudo().status).toBe(1);
  });

  it('--sem-dados com --backup é recusado', () => {
    const r = auditarTudo('--sem-dados', '--backup', 'x');
    expect(r.saida).toContain('Use --backup ou --sem-dados, um dos dois.');
    expect(r.status).toBe(1);
  });
});
