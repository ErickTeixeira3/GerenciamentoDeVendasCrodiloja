import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { RAIZ_DO_REPOSITORIO } from '../ops/lib/pastas.mjs';
import { backupMaisRecente, montarPassosDaAuditoria } from './tudo.mjs';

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

  it('pula passos de dados quando --pular-dados ou sem backup', () => {
    const passos = montarPassosDaAuditoria({ backup: null, comE2e: false });
    expect(passos.map((p: { nome: string }) => p.nome)).not.toContain('audit:schema (DoD-02)');
    expect(passos.map((p: { nome: string }) => p.nome)).toContain('knip (DoD-14)');
  });

  it('encontra o backup válido mais recente por manifesto.json e summary.json (inclusive via CRODILOJA_BACKUPS)', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'crodiloja-audit-tudo-'));
    try {
      fs.mkdirSync(path.join(tmp, '2026-12-18-pre-deploy'));
      fs.writeFileSync(path.join(tmp, '2026-12-18-pre-deploy', 'manifesto.json'), '{}');
      fs.writeFileSync(
        path.join(tmp, '2026-12-18-pre-deploy', 'summary.json'),
        JSON.stringify({ fim: '2026-12-18T12:00:00Z' }),
      );
      fs.mkdirSync(path.join(tmp, '2026-12-18-auditoria-final'));
      fs.writeFileSync(path.join(tmp, '2026-12-18-auditoria-final', 'manifesto.json'), '{}');
      fs.writeFileSync(
        path.join(tmp, '2026-12-18-auditoria-final', 'summary.json'),
        JSON.stringify({ fim: '2026-12-18T13:00:00Z' }),
      );
      fs.mkdirSync(path.join(tmp, '2026-12-19-incompleto'));
      fs.writeFileSync(path.join(tmp, '2026-12-19-incompleto', 'manifest.json'), '{}');
      expect(backupMaisRecente(tmp)).toBe(path.join(tmp, '2026-12-18-auditoria-final'));
      vi.stubEnv('CRODILOJA_BACKUPS', tmp);
      try {
        expect(backupMaisRecente()).toBe(path.join(tmp, '2026-12-18-auditoria-final'));
      } finally {
        vi.unstubAllEnvs();
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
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
