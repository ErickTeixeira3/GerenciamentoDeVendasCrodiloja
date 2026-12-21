// M016 (F6-T04; plano §6.3; D-59, D-68, D-74): `Uso/atual`, `Uso/{AAAA-MM}` e `Resumos/{AAAA-MM-DD}` calculados dos
// dados migrados (o resultado da M001 à M014, na ordem), pelo mesmo recálculo do `audit:invariantes`. Os resumos saem
// na `schemaVersao` atual deles (3, com `semRegraCentavos`: F11-T06), como o recálculo os grava.
import { SCHEMA_VERSAO_DO_RESUMO } from '@modulos/relatorios/infra/esquemas';
import { SCHEMA_VERSAO_V2 } from '@plataforma/infra/esquemas/base';
import { caminhosDaEmpresa } from '../../modelo/caminhosV2';
import { calcularResumos, calcularUsoAtual, calcularUsoDosMeses, lojasDaEmpresa } from '../../audit/lib/contadores';
import { auditoriaDeOperacao, type DocV2, type Migracao } from '../lib/comuns';
import type { ContextoDaMigracao } from '../lib/contexto';
import type { Documento } from '../lib/valores';

export const OPERACAO_DOS_CONTADORES = 'Migracao-M016-1';

/** O estado da empresa depois das migrações anteriores, na ordem (cada caminho fica com o último documento). */
export function estadoMigrado(ctx: ContextoDaMigracao, anteriores: readonly Migracao[]): Map<string, Documento> {
  const estado = new Map<string, Documento>();
  for (const m of anteriores) for (const d of m.gerar(ctx).documentos) estado.set(d.caminho, d.dados);
  return estado;
}

/** A M016 precisa das migrações anteriores; a lista vem do índice (`migracoes/index.ts`), sem ciclo de importação. */
export function criarM016(anteriores: () => readonly Migracao[]): Migracao {
  return {
    id: 'M016',
    descricao: 'Contadores e resumos: Uso/atual, Uso/{AAAA-MM} e Resumos/{AAAA-MM-DD} dos dados migrados',
    dependeDe: ['M001', 'M002', 'M005', 'M006', 'M007', 'M012', 'M014'],
    gerar(ctx) {
      const estado = estadoMigrado(ctx, anteriores());
      const { empresaId } = ctx.empresa;
      const contador = (dados: Documento, schemaVersao = SCHEMA_VERSAO_V2): Documento => ({
        atualizadoEm: ctx.raiz.lidaEm,
        ultimaOperacao: OPERACAO_DOS_CONTADORES,
        schemaVersao,
        ...dados,
      });
      const documentos: DocV2[] = [
        { caminho: ctx.v2.documento('empresa/Uso/atual'), dados: contador(calcularUsoAtual(estado, empresaId)) },
      ];
      for (const [mes, vendas] of calcularUsoDosMeses(estado, empresaId))
        documentos.push({ caminho: ctx.v2.documento('empresa/Uso', mes), dados: contador({ vendas }) });
      let dias = 0;
      for (const loja of lojasDaEmpresa(estado, empresaId)) {
        for (const [dia, resumo] of calcularResumos(estado, empresaId, loja)) {
          dias++;
          const caminho = caminhosDaEmpresa(empresaId, loja.id).v2.documento('loja/Resumos', dia);
          documentos.push({ caminho, dados: contador(resumo, SCHEMA_VERSAO_DO_RESUMO) });
        }
      }
      documentos.push(
        auditoriaDeOperacao(ctx, {
          entidade: 'Migracao',
          entidadeId: 'M016',
          lojaId: null,
          versao: 1,
          acao: 'CONTADORES',
          resumo: `Contadores e resumos calculados dos dados migrados: ${dias} dia(s) com vendas.`,
          em: ctx.raiz.lidaEm,
        }),
      );
      return { documentos, avisos: [] };
    },
  };
}
