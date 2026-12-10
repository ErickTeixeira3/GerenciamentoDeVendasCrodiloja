// Escrita de um movimento de estoque v1 (F3-T04): o que o domínio planejou (`MovimentoV1`) vira um incremento no
// documento do produto, com os campos absolutos (o depósito sem entrada, A1 e M3) e os metadados nos extras.
import type { Alvo, Dados, Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import type { EscritaV1, MovimentoV1 } from '../dominio/movimentosV1';

export function escreverMovimentoV1(escritas: Escritas, alvo: Alvo, movimento: MovimentoV1, extras: Dados): void {
  const deltas: Record<string, number> = {};
  const absolutos: Record<string, number> = {};
  const anotar = (campo: string, escrita: EscritaV1) => {
    if (escrita.tipo === 'somar') deltas[campo] = escrita.valor;
    else absolutos[campo] = escrita.valor;
  };
  if (movimento.total) anotar('estoque', movimento.total);
  if (movimento.deposito) anotar(`estoquePorDeposito.${movimento.deposito.depositoId}`, movimento.deposito.escrita);
  escritas.incrementar(alvo, deltas, { ...absolutos, ...extras });
}
