// Portas de importação e exportação de planilhas (F8-T10; prepara E-28).
import type { Result } from '@plataforma/dominio/erros';

import type { EscopoDaExportacao, PacoteDeExportacao, PlanilhaCsv } from '../dominio/exportacao';

export interface ExportadorDePlanilha {
  exportarJson(escopo: EscopoDaExportacao): Promise<Result<PacoteDeExportacao>>;
  exportarPlanilhas(escopo: EscopoDaExportacao): Promise<Result<readonly PlanilhaCsv[]>>;
}

/**
 * Ponto de encaixe reservado para importação futura de planilhas (E-28, plano §2.6, "Preparar"), sem uso até ela
 * ser construída. O teste de encaixe (F14-T06) está em `tests/extensao/importacaoDePlanilha.test.ts`.
 * @public
 */
export interface ImportadorDePlanilha {
  readonly tipo: string;
  validar(linhas: readonly Readonly<Record<string, string>>[]): readonly string[];
}
