// Contador de uso v2 (F6-T02.a; D-59, Q-30; plano §5.2): soma o uso do plano no mesmo lote da operação, só por
// incremento. Os cadastros com limite vão para `Uso/atual`; as vendas do mês, para `Uso/{AAAA-MM}`, com o mês no fuso
// da loja. Liga a porta `ContadorDeUso` às coleções da plataforma pela raiz de composição.
import { LIMITES } from '../assinatura/assinatura';
import type { ContadoresV2 } from '../aplicacao/documentosV2';
import type { ContadorDeUso } from '../aplicacao/portas';
import { mesNoFuso } from '../dominio/datas';

export interface OpcoesDoContadorDeUso {
  /** `empresa/Uso/atual`. */
  readonly usoAtual: ContadoresV2;
  /** `empresa/Uso` (um documento por mês). */
  readonly usoDoMes: ContadoresV2;
  /**
   * O fuso da loja, que dá o mês das vendas (D-67). Sem ele (as operações da empresa, sem loja: F14-T02, AF-48), as
   * vendas do mês são recusadas.
   */
  readonly fusoHorario?: string;
}

export function criarContadorDeUsoV2(opcoes: OpcoesDoContadorDeUso): ContadorDeUso {
  return {
    contar(escritas, uso) {
      if (!(LIMITES as readonly string[]).includes(uso.recurso)) {
        throw new Error(`Uso: recurso sem limite no plano: ${uso.recurso}`);
      }
      if (uso.recurso === 'vendasMes') {
        if (opcoes.fusoHorario === undefined) throw new Error('Uso: as vendas do mês só contam com o fuso da loja');
        const mes = mesNoFuso(uso.em, opcoes.fusoHorario);
        opcoes.usoDoMes.incrementar(escritas, mes, { vendas: uso.quantidade }, uso.operacao);
      } else {
        const deltas: Record<string, number> = { [uso.recurso]: uso.quantidade };
        for (const [chave, qtd] of Object.entries(uso.extras ?? {})) {
          if (!(LIMITES as readonly string[]).includes(chave) || chave === 'vendasMes') {
            throw new Error(`Uso: recurso extra inválido em Uso/atual: ${chave}`);
          }
          deltas[chave] = qtd;
        }
        opcoes.usoAtual.incrementar(escritas, undefined, deltas, uso.operacao);
      }
    },
  };
}
