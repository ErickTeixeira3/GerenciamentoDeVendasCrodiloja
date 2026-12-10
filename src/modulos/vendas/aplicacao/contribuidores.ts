// Contribuidores do lote de venda (F3-T10; D-63, D-73; plano §4.6 e §4.8). Um módulo acima de vendas (o resumo
// diário dos relatórios na F6-T10; o caixa, E-05; o histórico do cliente, E-01) acrescenta escritas ao lote da venda
// registrada, editada ou cancelada, sem editar vendas. O contribuidor não lê nada: só cria e incrementa.
import type { Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import type { EventoDaVendaV1 } from '../dominio/eventos';

export type EscritasDoContribuidor = Pick<Escritas, 'criar' | 'incrementar'>;

export interface ContribuidorDoLoteDeVenda {
  contribuir(evento: EventoDaVendaV1, escritas: EscritasDoContribuidor): void;
}

export const criarRegistroDeContribuidoresDoLote = (): Registro<ContribuidorDoLoteDeVenda> =>
  criarRegistro<ContribuidorDoLoteDeVenda>('vendas.contribuidoresDoLote');

/** Cada contribuidor, na ordem de registro, recebe só `criar` e `incrementar` do lote. */
export function aplicarContribuidores(
  contribuidores: Registro<ContribuidorDoLoteDeVenda>,
  evento: EventoDaVendaV1,
  lote: Escritas,
): void {
  const escritas: EscritasDoContribuidor = {
    criar: (alvo, dados) => lote.criar(alvo, dados),
    incrementar: (alvo, deltas, extras) => lote.incrementar(alvo, deltas, extras),
  };
  for (const [, contribuidor] of contribuidores.entradas()) contribuidor.contribuir(evento, escritas);
}
