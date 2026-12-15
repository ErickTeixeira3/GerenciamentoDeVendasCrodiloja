// Contribuidor do resumo do dia (F6-T10.b; D-68, D-73; plano §4.6, §4.8 e §5.2): no lote do registro e na transação
// da edição e do cancelamento, incrementa `Lojas/{l}/Resumos/{AAAA-MM-DD}` com a diferença que a operação causa, no
// fuso da loja, sem ler nada. O `app/` liga os contadores (`criarContadoresV2` com a chave de `Resumos`) e o registra
// em `vendas.contribuidoresDoLoteV2` na troca (T02.f).
import type { ContadoresV2 } from '@plataforma/aplicacao/documentosV2';
import type { ContribuidorDoLoteDeVendaV2 } from '@modulos/vendas/publico/aplicacao';
import { diferencaDoResumo } from '../dominio/resumoDoDia';

export interface OpcoesDoContribuidorDoResumo {
  /** `loja/Resumos` (um documento por dia). */
  readonly resumos: ContadoresV2;
  readonly fusoHorario: string;
}

export function criarContribuidorDoResumo(opcoes: OpcoesDoContribuidorDoResumo): ContribuidorDoLoteDeVendaV2 {
  return {
    contribuir({ anterior, nova, operacao }, escritas) {
      for (const { dia, deltas } of diferencaDoResumo(anterior, nova, opcoes.fusoHorario)) {
        opcoes.resumos.incrementar(escritas, dia, deltas, operacao);
      }
    },
  };
}
